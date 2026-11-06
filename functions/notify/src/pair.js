// Pairing an agent, like signing in to a TV:
//
//   1. The agent calls POST /pair {"name"} and gets a deviceCode (kept secret) and a short userCode.
//   2. You get a push "Pair request: <name>" showing the same userCode. Tap it, check the code, approve.
//      The app flips the row to `approved` with your own session; the function is not involved.
//   3. The agent polls POST /pair/poll {"deviceCode"}. The first poll after approval mints its token,
//      stores only the token's hash, and returns the token once.
//
// Denying or revoking deletes the row, so the deviceCode and token both stop working at once.
import { ID, Permission, Query, Role } from 'node-appwrite';
import { secret, sha256, str, userCode } from './util.js';

const PAIR_TTL_MS = 10 * 60 * 1000;
const MAX_PENDING = 3; // POST /pair needs no token, so cap how many requests can nag you at once.

export async function pairStart({ res, log, error }, db, input) {
  const name = str(input.name);
  if (!name) return res.json({ error: '`name` is required, e.g. "Claude Code on MacBook"' }, 400);
  if (name.length > 64) return res.json({ error: '`name` is longer than 64 characters' }, 400);

  const now = new Date();
  const pending = await db.tables.listRows({
    databaseId: db.databaseId,
    tableId: db.agents,
    queries: [Query.equal('status', 'pending'), Query.greaterThan('expiresAt', now.toISOString()), Query.limit(1)],
  });
  if (pending.total >= MAX_PENDING) return res.json({ error: 'Too many pending pair requests, try again later' }, 429);

  const deviceCode = secret('dev_');
  const code = userCode();
  const owner = Role.user(db.owner);
  const row = await db.tables.createRow({
    databaseId: db.databaseId,
    tableId: db.agents,
    rowId: ID.unique(),
    data: {
      name,
      code,
      status: 'pending',
      deviceHash: sha256(deviceCode),
      expiresAt: new Date(now.getTime() + PAIR_TTL_MS).toISOString(),
    },
    permissions: [Permission.read(owner), Permission.update(owner), Permission.delete(owner)],
  });

  try {
    await db.messaging.createPush({
      messageId: ID.unique(),
      title: `Pair request: ${name}`,
      body: `Wants to send you pings. Code ${code}. Tap to review.`,
      users: [db.owner],
      data: { type: 'pair', pairId: row.$id },
    });
  } catch (e) {
    // Still approvable from Settings > Agents.
    error(`pair push failed for ${row.$id}: ${e.message}`);
  }
  log(`pair requested ${row.$id} (${name})`);
  return res.json({ deviceCode, userCode: code, expiresIn: PAIR_TTL_MS / 1000, interval: 3 }, 201);
}

export async function pairPoll({ res, log }, db, input) {
  const deviceCode = str(input.deviceCode);
  if (!deviceCode) return res.json({ error: '`deviceCode` is required' }, 400);

  const { rows } = await db.tables.listRows({
    databaseId: db.databaseId,
    tableId: db.agents,
    queries: [Query.equal('deviceHash', sha256(deviceCode)), Query.limit(1)],
  });
  const row = rows[0];
  if (!row) return res.json({ status: 'denied', error: 'Denied, expired or already used' }, 404);

  if (row.status === 'pending') {
    if (Date.parse(row.expiresAt) < Date.now()) {
      await db.tables.deleteRow({ databaseId: db.databaseId, tableId: db.agents, rowId: row.$id });
      return res.json({ status: 'expired', error: 'Not approved in time, pair again' }, 410);
    }
    return res.json({ status: 'pending' }, 202);
  }

  if (row.status === 'approved') {
    const token = secret('exp_');
    await db.tables.updateRow({
      databaseId: db.databaseId,
      tableId: db.agents,
      rowId: row.$id,
      // Clearing deviceHash makes this deviceCode single-use.
      data: { status: 'active', tokenHash: sha256(token), deviceHash: null, expiresAt: null },
    });
    log(`paired ${row.$id} (${row.name})`);
    return res.json({ status: 'approved', name: row.name, token }, 200);
  }

  return res.json({ status: row.status, error: 'Already paired' }, 409);
}
