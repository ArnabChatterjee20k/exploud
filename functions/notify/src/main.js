// The one function CI and agents call to ping you.
//
//   POST /           send a ping. Authorization: Bearer <NOTIFY_TOKEN or a paired agent's token>
//   POST /pair       an agent asks to pair: {"name":"Claude Code on MacBook"}
//   POST /pair/poll  the agent polls with its deviceCode until you approve in the app
//
// A ping is stored in the inbox table (readable only by you) and sent with Appwrite Messaging to
// your user, which Appwrite Push delivers on users/<OWNER_USER_ID>.
import { Client, ID, Messaging, Permission, Query, Role, TablesDB } from 'node-appwrite';
import { pairPoll, pairStart } from './pair.js';
import { readJson, safeEqual, sha256, str } from './util.js';

const LIMITS = { title: 200, body: 1000, url: 2000, source: 64 };

export default async (ctx) => {
  const { req, res } = ctx;
  const env = process.env;
  if (!env.OWNER_USER_ID) return res.json({ error: 'OWNER_USER_ID is not set' }, 500);
  if (req.method !== 'POST') return res.json({ error: 'Use POST' }, 405);

  const input = readJson(req);
  if (!input) return res.json({ error: 'Body must be JSON' }, 400);

  const client = new Client()
    .setEndpoint(env.APPWRITE_FUNCTION_API_ENDPOINT)
    .setProject(env.APPWRITE_FUNCTION_PROJECT_ID)
    .setKey(req.headers['x-appwrite-key']); // dynamic key, scopes from appwrite.config.json
  const db = {
    tables: new TablesDB(client),
    messaging: new Messaging(client),
    databaseId: env.DATABASE_ID ?? 'exploud',
    notifications: env.TABLE_ID ?? 'notifications',
    agents: env.AGENTS_TABLE_ID ?? 'agents',
    owner: env.OWNER_USER_ID,
  };

  const path = (req.path || '/').replace(/\/+$/, '') || '/';
  if (path === '/pair') return pairStart(ctx, db, input);
  if (path === '/pair/poll') return pairPoll(ctx, db, input);
  if (path === '/') return send(ctx, db, input);
  return res.json({ error: 'Not found' }, 404);
};

async function send({ req, res, log, error }, db, input) {
  const sender = await authenticate(db, req.headers['authorization']);
  if (!sender) return res.json({ error: 'Unauthorized' }, 401);

  const title = str(input.title);
  const body = str(input.body);
  const url = str(input.url);
  // A paired agent always pings under the name you approved; the shared token names itself.
  const source = sender.agent ? sender.agent.name : str(input.source);
  if (!title) return res.json({ error: '`title` is required' }, 400);
  for (const [k, v] of Object.entries({ title, body, url, source })) {
    if (v && v.length > LIMITS[k]) return res.json({ error: `\`${k}\` is longer than ${LIMITS[k]} characters` }, 400);
  }
  if (url) {
    const problem = checkUrl(url, process.env.ALLOWED_HOSTS ?? '');
    if (problem) return res.json({ error: problem }, 400);
  }

  const owner = Role.user(db.owner);
  const row = await db.tables.createRow({
    databaseId: db.databaseId,
    tableId: db.notifications,
    rowId: ID.unique(),
    data: { title, body, url, source, read: false },
    permissions: [Permission.read(owner), Permission.update(owner), Permission.delete(owner)],
  });

  if (sender.agent) {
    db.tables
      .updateRow({ databaseId: db.databaseId, tableId: db.agents, rowId: sender.agent.$id, data: { lastUsedAt: new Date().toISOString() } })
      .catch((e) => error(`lastUsedAt for ${sender.agent.$id}: ${e.message}`));
  }

  // `data` values are strings; the app reads url/source/notificationId from it on tap.
  const data = { notificationId: row.$id };
  if (url) data.url = url;
  if (source) data.source = source;

  try {
    const message = await db.messaging.createPush({
      messageId: ID.unique(),
      title: source ? `${source}: ${title}` : title,
      body: body ?? '',
      users: [db.owner],
      data,
    });
    log(`sent ${message.$id} for row ${row.$id} (${sender.agent ? `agent ${sender.agent.$id}` : 'shared token'})`);
    return res.json({ ok: true, id: row.$id, messageId: message.$id }, 201);
  } catch (e) {
    // The row is saved, so it still shows in the inbox even if the push failed.
    error(`push failed for row ${row.$id}: ${e.message}`);
    return res.json({ ok: false, id: row.$id, error: 'Saved to inbox, but the push failed' }, 502);
  }
}

/** The shared NOTIFY_TOKEN, or a paired agent's token (only its hash is stored). */
async function authenticate(db, header) {
  const token = (header ?? '').replace(/^Bearer\s+/i, '');
  if (!token) return null;
  const shared = process.env.NOTIFY_TOKEN;
  if (shared && safeEqual(token, shared)) return { agent: null };
  if (!token.startsWith('exp_')) return null;
  const { rows } = await db.tables.listRows({
    databaseId: db.databaseId,
    tableId: db.agents,
    queries: [Query.equal('tokenHash', sha256(token)), Query.equal('status', 'active'), Query.limit(1)],
  });
  return rows[0] ? { agent: rows[0] } : null;
}

/** https only, host on the allowlist. ALLOWED_HOSTS: comma list, `*.example.com` matches subdomains. */
function checkUrl(raw, allowed) {
  let u;
  try {
    u = new URL(raw);
  } catch {
    return '`url` is not a valid URL';
  }
  if (u.protocol !== 'https:') return '`url` must be https';
  const host = u.hostname.toLowerCase();
  const ok = allowed
    .split(',')
    .map((h) => h.trim().toLowerCase())
    .filter(Boolean)
    .some((rule) => (rule.startsWith('*.') ? host.endsWith(rule.slice(1)) : host === rule));
  return ok ? null : `\`url\` host ${host} is not in ALLOWED_HOSTS`;
}
