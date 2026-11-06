import { useEffect } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Icon } from '@/components/ui';
import type { Envelope } from '@/lib/push';
import { colors, radius, space, type } from '@/theme';

/** In-app banner for a ping that arrives while the app is open. Tap to open it. */
export function Toast({ envelope, onPress, onHide }: { envelope: Envelope | null; onPress: () => void; onHide: () => void }) {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!envelope) return;
    const t = setTimeout(onHide, 6000);
    return () => clearTimeout(t);
  }, [envelope, onHide]);

  if (!envelope?.notification?.title && !envelope?.notification?.body) return null;
  // notify prefixes the source for the system notification; the toast shows the source on its own line.
  const source = envelope.data?.source;
  const title = source && envelope.notification?.title?.startsWith(`${source}: `)
    ? envelope.notification.title.slice(source.length + 2)
    : envelope.notification?.title;

  return (
    <Pressable
      style={({ pressed }) => [styles.toast, { top: insets.top + space.sm }, pressed && { backgroundColor: colors.surfaceRaised }]}
      onPress={onPress}
      accessibilityRole="button"
    >
      <View style={styles.icon}>
        <Icon name="bell" size={16} color={colors.accent} />
      </View>
      <View style={{ flex: 1, gap: 2 }}>
        <Text style={type.label} numberOfLines={1}>
          {envelope.data?.source ?? 'New ping'}
        </Text>
        <Text style={type.headline} numberOfLines={1}>
          {title}
        </Text>
        {envelope.notification?.body ? (
          <Text style={[type.callout, { color: colors.mute }]} numberOfLines={2}>
            {envelope.notification.body}
          </Text>
        ) : null}
      </View>
      {envelope.data?.url ? <Icon name="chevron-right" size={18} color={colors.faint} /> : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    padding: space.md,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
    elevation: 12,
  },
  icon: { width: 36, height: 36, borderRadius: 18, backgroundColor: colors.accentSoft, alignItems: 'center', justifyContent: 'center' },
});
