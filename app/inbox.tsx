import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, FlatList, Pressable, RefreshControl, StyleSheet, Text, View } from 'react-native';
import { Eyebrow } from '@/components/ui';
import { deleteInboxItem, inboxChanged, listInbox, markRead, type InboxItem } from '@/lib/inbox';
import { colors, radius, space, type } from '@/theme';

export default function Inbox() {
  const router = useRouter();
  const [items, setItems] = useState<InboxItem[]>([]);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await listInbox());
      setError(null);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      load();
    }, [load]),
  );
  useEffect(() => inboxChanged.subscribe(load), [load]);

  const open = (item: InboxItem) => {
    if (!item.read) {
      setItems((xs) => xs.map((x) => (x.$id === item.$id ? { ...x, read: true } : x)));
      markRead(item.$id).catch(() => {});
    }
    if (item.url) router.push({ pathname: '/web', params: { url: item.url, title: item.source ?? '' } });
  };

  const remove = (item: InboxItem) =>
    Alert.alert('Delete notification?', item.title, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
        style: 'destructive',
        onPress: async () => {
          setItems((xs) => xs.filter((x) => x.$id !== item.$id));
          await deleteInboxItem(item.$id).catch(load);
        },
      },
    ]);

  const unread = items.filter((i) => !i.read).length;

  return (
    <FlatList
      style={{ backgroundColor: colors.canvas }}
      contentContainerStyle={{ padding: space.xl, gap: space.md }}
      data={items}
      keyExtractor={(i) => i.$id}
      refreshControl={
        <RefreshControl
          refreshing={refreshing}
          colors={[colors.onPrimary]}
          progressBackgroundColor={colors.primary}
          onRefresh={async () => {
            setRefreshing(true);
            await load();
            setRefreshing(false);
          }}
        />
      }
      ListHeaderComponent={
        <View style={{ gap: space.sm, marginBottom: space.md }}>
          <Eyebrow>
            {items.length} total · {unread} unread
          </Eyebrow>
          {error ? <Text style={[type.bodySm, { color: colors.sunset }]}>{error}</Text> : null}
        </View>
      }
      ListEmptyComponent={
        !error ? (
          <View style={styles.empty}>
            <Text style={type.bodyMd}>Nothing yet.</Text>
            <Text style={type.bodySm}>Pings from CI and agents land here.</Text>
          </View>
        ) : undefined
      }
      renderItem={({ item }) => (
        <Pressable
          style={({ pressed }) => [styles.row, pressed && { backgroundColor: colors.canvasSoft }]}
          onPress={() => open(item)}
          onLongPress={() => remove(item)}
        >
          <View style={styles.meta}>
            <View style={styles.sourceRow}>
              {!item.read ? <View style={styles.dot} /> : null}
              <Eyebrow small color={item.read ? colors.mute : colors.ink}>
                {item.source ?? 'ping'}
              </Eyebrow>
            </View>
            <Eyebrow small>{timeAgo(item.$createdAt)}</Eyebrow>
          </View>
          <Text style={[type.bodyMd, item.read && { color: colors.body }]}>{item.title}</Text>
          {item.body ? <Text style={type.bodySm}>{item.body}</Text> : null}
          {item.url ? (
            <Text style={[type.bodySm, { color: colors.mute }]} numberOfLines={1}>
              {item.url.replace(/^https:\/\//, '')}
            </Text>
          ) : null}
        </Pressable>
      )}
    />
  );
}

function timeAgo(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  if (s < 86400) return `${Math.floor(s / 3600)}h`;
  return `${Math.floor(s / 86400)}d`;
}

const styles = StyleSheet.create({
  row: {
    backgroundColor: colors.canvasCard,
    borderRadius: radius.sm,
    padding: space.lg,
    borderWidth: 1,
    borderColor: colors.hairline,
    gap: space.xs,
  },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.xs },
  sourceRow: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 6, height: 6, borderRadius: radius.pill, backgroundColor: colors.sunset },
  empty: {
    gap: space.sm,
    padding: space['3xl'],
    borderRadius: radius.sm,
    backgroundColor: colors.canvasSoft,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
});
