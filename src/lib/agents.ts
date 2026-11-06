import { Models, Query } from 'react-native-appwrite';
import { config, tables } from './appwrite';

/** A row in the agents table (see functions/notify/src/pair.js). Hashes never leave the server's side. */
export type Agent = Models.Row & {
  name: string;
  code: string;
  status: 'pending' | 'approved' | 'active';
  expiresAt: string | null;
  lastUsedAt: string | null;
};

const where = { databaseId: config.databaseId, tableId: config.agentsTableId };
const columns = Query.select(['$id', '$createdAt', '$updatedAt', 'name', 'code', 'status', 'expiresAt', 'lastUsedAt']);

export async function listAgents() {
  const res = await tables.listRows<Agent>({ ...where, queries: [columns, Query.orderDesc('$createdAt'), Query.limit(100)] });
  // Pending requests that ran out are dead; the next poll or pair request cleans them up.
  return res.rows.filter((a) => !isExpired(a));
}

export async function getAgent(rowId: string) {
  return tables.getRow<Agent>({ ...where, rowId, queries: [columns] });
}

/** Approve with your own session: the agent's next poll then receives its token. */
export async function approveAgent(rowId: string) {
  await tables.updateRow({ ...where, rowId, data: { status: 'approved' } });
}

/** Deny a request or revoke a paired agent: its code and token stop working immediately. */
export async function removeAgent(rowId: string) {
  await tables.deleteRow({ ...where, rowId });
}

export const isExpired = (a: Agent) => a.status === 'pending' && !!a.expiresAt && Date.parse(a.expiresAt) < Date.now();

export function timeAgo(iso: string | null) {
  if (!iso) return null;
  const s = Math.max(0, (Date.now() - Date.parse(iso)) / 1000);
  if (s < 60) return 'just now';
  if (s < 3600) return `${Math.floor(s / 60)} min ago`;
  if (s < 86400) return `${Math.floor(s / 3600)} h ago`;
  return `${Math.floor(s / 86400)} d ago`;
}
