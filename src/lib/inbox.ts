import { Models, Query } from 'react-native-appwrite';
import { config, tables } from './appwrite';

export type InboxItem = Models.Row & {
  title: string;
  body: string | null;
  url: string | null;
  source: string | null;
  read: boolean;
};

export async function listInbox(limit = 100) {
  const res = await tables.listRows<InboxItem>({
    databaseId: config.databaseId,
    tableId: config.notificationsTableId,
    queries: [Query.orderDesc('$createdAt'), Query.limit(limit)],
  });
  return res.rows;
}

export async function markRead(rowId: string) {
  await tables.updateRow({
    databaseId: config.databaseId,
    tableId: config.notificationsTableId,
    rowId,
    data: { read: true },
  });
}

export async function deleteInboxItem(rowId: string) {
  await tables.deleteRow({ databaseId: config.databaseId, tableId: config.notificationsTableId, rowId });
}

// Tiny change signal so the inbox refreshes when a message lands while the app is open.
const listeners = new Set<() => void>();
export const inboxChanged = {
  emit: () => listeners.forEach((l) => l()),
  subscribe: (l: () => void) => {
    listeners.add(l);
    return () => void listeners.delete(l);
  },
};

export async function countUnread() {
  const res = await tables.listRows<InboxItem>({
    databaseId: config.databaseId,
    tableId: config.notificationsTableId,
    queries: [Query.equal('read', [false]), Query.limit(1)],
  });
  return res.total;
}

export async function markAllRead(items: InboxItem[]) {
  await Promise.all(items.filter((i) => !i.read).map((i) => markRead(i.$id)));
}
