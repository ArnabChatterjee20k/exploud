import { useRouter } from 'expo-router';
import { Alert, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eyebrow, Pill } from '@/components/ui';
import { hostOf, useQuickLinks, type QuickLink } from '@/lib/links';
import { colors, radius, space, type } from '@/theme';

export default function Home() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { links, remove } = useQuickLinks();

  const openLink = (l: QuickLink) => router.push({ pathname: '/web', params: { url: l.url, title: l.title } });

  const manage = (l: QuickLink) =>
    Alert.alert(l.title, l.url, [
      { text: 'Edit', onPress: () => router.push({ pathname: '/link', params: { id: l.id } }) },
      { text: 'Delete', style: 'destructive', onPress: () => remove(l.id) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <View style={[styles.root, { paddingTop: insets.top + space.md }]}>
      <View style={styles.nav}>
        <Eyebrow small>Exploud</Eyebrow>
        <View style={styles.navActions}>
          <Pill size="sm" label="Inbox" onPress={() => router.push('/inbox')} />
          <Pill size="sm" label="Settings" onPress={() => router.push('/settings')} />
        </View>
      </View>

      <FlatList
        data={links}
        keyExtractor={(l) => l.id}
        numColumns={2}
        columnWrapperStyle={{ gap: space.md }}
        contentContainerStyle={{ paddingHorizontal: space.xl, gap: space.md, paddingBottom: 140 }}
        ListHeaderComponent={
          <View style={styles.hero}>
            <Eyebrow>Quick links · {links.length}</Eyebrow>
            <Text style={type.displayMd}>Where to?</Text>
          </View>
        }
        ListEmptyComponent={
          <View style={styles.empty}>
            <Text style={type.bodyMd}>No quick links yet.</Text>
            <Text style={type.bodySm}>Add a site you check often. Long-press a link to edit it.</Text>
          </View>
        }
        renderItem={({ item }) => (
          <Pressable
            style={({ pressed }) => [styles.tile, pressed && { backgroundColor: colors.canvasSoft }]}
            onPress={() => openLink(item)}
            onLongPress={() => manage(item)}
          >
            <Eyebrow small>{hostOf(item.url)}</Eyebrow>
            <Text style={type.displayXs} numberOfLines={2}>
              {item.title}
            </Text>
          </Pressable>
        )}
      />

      <Pressable
        style={({ pressed }) => [styles.fab, { bottom: insets.bottom + space.xl }, pressed && { opacity: 0.8 }]}
        onPress={() => router.push('/link')}
        accessibilityLabel="Add quick link"
      >
        <Text style={styles.fabText}>+</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  nav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: space.xl,
    paddingBottom: space.md,
  },
  navActions: { flexDirection: 'row', gap: space.sm },
  hero: { gap: space.md, paddingTop: space['2xl'], paddingBottom: space.xl },
  empty: {
    gap: space.sm,
    padding: space['3xl'],
    borderRadius: radius.sm,
    backgroundColor: colors.canvasSoft,
    borderWidth: 1,
    borderColor: colors.hairline,
  },
  tile: {
    flex: 1,
    maxWidth: '50%',
    minHeight: 120,
    justifyContent: 'space-between',
    gap: space.lg,
    backgroundColor: colors.canvasCard,
    borderColor: colors.hairline,
    borderWidth: 1,
    borderRadius: radius.sm,
    padding: space.lg,
  },
  fab: {
    position: 'absolute',
    right: space.xl,
    width: 56,
    height: 56,
    borderRadius: radius.pill,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fabText: { ...type.displaySm, color: colors.onPrimary, lineHeight: 34 },
});
