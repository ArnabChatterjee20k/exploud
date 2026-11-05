// POST /  — the one endpoint CI and agents call to ping you.
//
//   curl -X POST "$EXPLOUD_URL" \
//     -H "Authorization: Bearer $EXPLOUD_TOKEN" -H "Content-Type: application/json" \
//     -d '{"title":"Drop ready","body":"3 new renders","url":"https://…","source":"generative-assets"}'
//
// It stores the notification in the inbox table (readable only by you) and sends it with
// Appwrite Messaging to your user, which Appwrite Push delivers on users/<OWNER_USER_ID>.
import { timingSafeEqual } from 'node:crypto';
import { Client, ID, Messaging, Permission, Role, TablesDB } from 'node-appwrite';

const LIMITS = { title: 200, body: 1000, url: 2000, source: 64 };

export default async ({ req, res, log, error }) => {
  const env = process.env;
  if (req.method !== 'POST') return res.json({ error: 'Use POST' }, 405);

  // Shared bearer token, compared in constant time.
  const token = (req.headers['authorization'] ?? '').replace(/^Bearer\s+/i, '');
  if (!env.NOTIFY_TOKEN || !safeEqual(token, env.NOTIFY_TOKEN)) return res.json({ error: 'Unauthorized' }, 401);
  if (!env.OWNER_USER_ID) return res.json({ error: 'OWNER_USER_ID is not set' }, 500);

  let input;
  try {
    input = typeof req.bodyJson === 'object' && req.bodyJson ? req.bodyJson : JSON.parse(req.bodyText || '{}');
  } catch {
    return res.json({ error: 'Body must be JSON' }, 400);
  }

  const title = str(input.title);
  const body = str(input.body);
  const source = str(input.source);
  const url = str(input.url);
  if (!title) return res.json({ error: '`title` is required' }, 400);
  for (const [k, v] of Object.entries({ title, body, url, source })) {
    if (v && v.length > LIMITS[k]) return res.json({ error: `\`${k}\` is longer than ${LIMITS[k]} characters` }, 400);
  }
  if (url) {
    const problem = checkUrl(url, env.ALLOWED_HOSTS ?? '');
    if (problem) return res.json({ error: problem }, 400);
  }

  const client = new Client()
    .setEndpoint(env.APPWRITE_FUNCTION_API_ENDPOINT)
    .setProject(env.APPWRITE_FUNCTION_PROJECT_ID)
    .setKey(req.headers['x-appwrite-key']); // dynamic key, scopes from appwrite.config.json

  const owner = Role.user(env.OWNER_USER_ID);
  const row = await new TablesDB(client).createRow({
    databaseId: env.DATABASE_ID ?? 'exploud',
    tableId: env.TABLE_ID ?? 'notifications',
    rowId: ID.unique(),
    data: { title, body, url, source, read: false },
    permissions: [Permission.read(owner), Permission.update(owner), Permission.delete(owner)],
  });

  // `data` values are strings; the app reads url/source/notificationId from it on tap.
  const data = { notificationId: row.$id };
  if (url) data.url = url;
  if (source) data.source = source;

  try {
    const message = await new Messaging(client).createPush({
      messageId: ID.unique(),
      title: source ? `${source}: ${title}` : title,
      body: body ?? '',
      users: [env.OWNER_USER_ID],
      data,
    });
    log(`sent ${message.$id} for row ${row.$id}`);
    return res.json({ ok: true, id: row.$id, messageId: message.$id }, 201);
  } catch (e) {
    // The row is saved, so it still shows in the inbox even if the push failed.
    error(`push failed for row ${row.$id}: ${e.message}`);
    return res.json({ ok: false, id: row.$id, error: 'Saved to inbox, but the push failed' }, 502);
  }
};

function str(v) {
  if (v === undefined || v === null) return null;
  const s = String(v).trim();
  return s || null;
}

function safeEqual(a, b) {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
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
