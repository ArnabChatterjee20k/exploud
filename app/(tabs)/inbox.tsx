import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, SectionList, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dot, EmptyState, Favicon, IconButton, ScreenHeader } from '@/components/ui';
import { deleteInboxItem, inboxChanged, listInbox, markAllRead, markRead, type InboxItem } from '@/lib/inbox';
import { hostOf } from '@/lib/links';
import { colors, radius, space, type } from '@/theme';

export default function Inbox() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [items, setItems] = useState<InboxItem[] | null>(null);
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

  const unread = items?.filter((i) => !i.read).length ?? 0;
  const sections = useMemo(() => groupByDay(items ?? []), [items]);

  const setRead = (item: InboxItem) => {
    setItems((xs) => xs?.map((x) => (x.$id === item.$id ? { ...x, read: true } : x)) ?? null);
    markRead(item.$id).then(inboxChanged.emit, () => {});
  };

  const open = (item: InboxItem) => {
    if (!item.read) setRead(item);
    if (item.url) router.push({ pathname: '/web', params: { url: item.url, title: item.source ?? '' } });
  };

  const manage = (item: InboxItem) =>
    Alert.alert(item.title, item.source ?? undefined, [
      ...(!item.read ? [{ text: 'Mark as read', onPress: () => setRead(item) }] : []),
      {
        text: 'Delete',
        style: 'destructive' as const,
        onPress: async () => {
          setItems((xs) => xs?.filter((x) => x.$id !== item.$id) ?? null);
          await deleteInboxItem(item.$id).then(inboxChanged.emit, load);
        },
      },
      { text: 'Cancel', style: 'cancel' as const },
    ]);

  const readAll = async () => {
    if (!items) return;
    setItems(items.map((x) => ({ ...x, read: true })));
    await markAllRead(items).catch(load);
    inboxChanged.emit();
  };

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top }}>
      <ScreenHeader
        title="Inbox"
        subtitle={items ? (unread ? `${unread} unread` : 'All caught up') : undefined}
        actions={<IconButton name="check-circle" label="Mark all as read" onPress={readAll} disabled={!unread} />}
      />
      <SectionList
        sections={sections}
        keyExtractor={(i) => i.$id}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={{ paddingBottom: space['3xl'], flexGrow: 1 }}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            tintColor={colors.ink}
            colors={[colors.onPrimary]}
            progressBackgroundColor={colors.primary}
            onRefresh={async () => {
              setRefreshing(true);
              await load();
              setRefreshing(false);
            }}
          />
        }
        ListHeaderComponent={error ? <Text style={[type.callout, styles.error]}>{error}</Text> : undefined}
        ListEmptyComponent={
          items && !error ? (
            <EmptyState icon="bell" title="Nothing yet" body="Pings from your CI runs and agents show up here." />
          ) : undefined
        }
        renderSectionHeader={({ section }) => <Text style={[type.label, styles.day]}>{section.title}</Text>}
        renderItem={({ item, index, section }) => (
          <Pressable
            onPress={() => open(item)}
            onLongPress={() => manage(item)}
            style={({ pressed }) => [
              styles.item,
              index === 0 && styles.first,
              index === section.data.length - 1 && styles.last,
              pressed && { backgroundColor: colors.surfaceRaised },
            ]}
          >
            {index > 0 ? <View style={styles.separator} /> : null}
            <View style={styles.unread}>{!item.read ? <Dot /> : null}</View>
            <Favicon url={item.url} label={item.source ?? item.title} size={32} />
            <View style={{ flex: 1, gap: 2 }}>
              <View style={styles.meta}>
                <Text style={[type.label, !item.read && { color: colors.body }]} numberOfLines={1}>
                  {item.source ?? (item.url ? hostOf(item.url) : 'Ping')}
                </Text>
                <Text style={type.caption}>{timeOf(item.$createdAt)}</Text>
              </View>
              <Text style={[type.headline, item.read && { color: colors.body }]} numberOfLines={2}>
                {item.title}
              </Text>
              {item.body ? (
                <Text style={[type.callout, { color: colors.mute }]} numberOfLines={2}>
                  {item.body}
                </Text>
              ) : null}
            </View>
          </Pressable>
        )}
      />
    </View>
  );
}

function groupByDay(items: InboxItem[]) {
  const groups = new Map<string, InboxItem[]>();
  for (const item of items) {
    const key = dayLabel(item.$createdAt);
    groups.set(key, [...(groups.get(key) ?? []), item]);
  }
  return [...groups].map(([title, data]) => ({ title, data }));
}

function dayLabel(iso: string) {
  const d = new Date(iso);
  const today = new Date();
  const start = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const days = Math.round((start(today) - start(d)) / 86_400_000);
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  return d.toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short' });
}

function timeOf(iso: string) {
  const s = Math.max(0, (Date.now() - new Date(iso).getTime()) / 1000);
  if (s < 60) return 'now';
  if (s < 3600) return `${Math.floor(s / 60)}m`;
  return new Date(iso).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' });
}

const styles = StyleSheet.create({
  day: { marginHorizontal: space['3xl'], marginTop: space.lg, marginBottom: space.sm },
  item: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: space.md,
    marginHorizontal: space.lg,
    paddingVertical: space.md,
    paddingRight: space.lg,
    backgroundColor: colors.surface,
  },
  first: { borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg },
  last: { borderBottomLeftRadius: radius.lg, borderBottomRightRadius: radius.lg },
  separator: { position: 'absolute', top: 0, left: 58, right: 0, height: StyleSheet.hairlineWidth, backgroundColor: colors.hairline },
  unread: { width: 14, alignItems: 'center', paddingTop: 12 },
  meta: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: space.sm },
  error: { color: colors.danger, marginHorizontal: space.xl, marginBottom: space.md },
});
