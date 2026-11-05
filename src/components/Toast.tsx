import { useEffect } from 'react';
import { Pressable, StyleSheet, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Eyebrow } from '@/components/ui';
import type { Envelope } from '@/lib/push';
import { colors, radius, space, type } from '@/theme';

/** In-app banner for a message that arrives while the app is open. */
export function Toast({ envelope, onPress, onHide }: { envelope: Envelope | null; onPress: () => void; onHide: () => void }) {
  const insets = useSafeAreaInsets();

  useEffect(() => {
    if (!envelope) return;
    const t = setTimeout(onHide, 5000);
    return () => clearTimeout(t);
  }, [envelope, onHide]);

  if (!envelope?.notification?.title && !envelope?.notification?.body) return null;

  return (
    <Pressable style={[styles.toast, { top: insets.top + space.sm }]} onPress={onPress}>
      <Eyebrow small>{envelope.data?.source ?? 'New ping'}</Eyebrow>
      <Text style={type.bodyMd} numberOfLines={1}>
        {envelope.notification?.title}
      </Text>
      {envelope.notification?.body ? (
        <Text style={type.bodySm} numberOfLines={2}>
          {envelope.notification.body}
        </Text>
      ) : null}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: space.md,
    right: space.md,
    paddingVertical: space.md,
    paddingHorizontal: space.lg,
    borderRadius: radius.sm,
    backgroundColor: colors.canvas,
    borderWidth: 1,
    borderColor: colors.pillBorder,
    gap: space.xxs,
  },
});
