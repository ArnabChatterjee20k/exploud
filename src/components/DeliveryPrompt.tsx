import { useEffect, useState } from 'react';
import { Linking, Modal, Pressable, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, type IconName } from '@/components/ui';
import { allowExactAlarms, allowUnrestrictedBattery, deliveryReady, useDeliveryStatus } from '@/lib/delivery';
import { colors, radius, space, type } from '@/theme';

/**
 * Shown each time the app opens until background delivery has what it needs. "Not now" hides it
 * until the next launch. Closes itself once both permissions are granted.
 */
export function DeliveryPrompt() {
  const insets = useSafeAreaInsets();
  const { status } = useDeliveryStatus();
  const [dismissed, setDismissed] = useState(false);
  const [visible, setVisible] = useState(false);

  useEffect(() => {
    if (!status) return;
    setVisible(!dismissed && !deliveryReady(status));
  }, [status, dismissed]);

  if (!status) return null;

  return (
    <Modal
      visible={visible}
      transparent
      animationType="slide"
      statusBarTranslucent
      onRequestClose={() => setDismissed(true)}
    >
      <Pressable style={styles.scrim} onPress={() => setDismissed(true)} />
      <View style={[styles.sheet, { paddingBottom: Math.max(insets.bottom, space.lg) + space.sm }]}>
        <View style={styles.grabber} />
        <View style={styles.icon}>
          <Icon name="bell" size={22} color={colors.accent} />
        </View>
        <Text style={type.title}>Get pings while Exploud is closed</Text>
        <Text style={[type.callout, { color: colors.mute }]}>
          Exploud checks for pings in the background. Android only lets it do that on time with these two permissions;
          without them pings can wait until you open the app.
        </Text>

        <View style={styles.list}>
          <Step
            icon="clock"
            title="Alarms & reminders"
            text="Wake up about once a minute to fetch pings"
            done={status.exactAlarms}
            onPress={allowExactAlarms}
          />
          <Step
            icon="battery-charging"
            title="Battery: Unrestricted"
            text="Stop Android pausing Exploud in the background"
            done={status.ignoringBatteryOptimizations && !status.backgroundRestricted}
            onPress={status.ignoringBatteryOptimizations ? () => Linking.openSettings() : allowUnrestrictedBattery}
          />
        </View>
        <Text style={type.caption}>
          If a button opens App info instead, look for "Alarms & reminders" and "Battery" there. On Xiaomi phones also
          turn on Autostart.
        </Text>

        <Button label="Not now" variant="secondary" onPress={() => setDismissed(true)} />
      </View>
    </Modal>
  );
}

function Step({
  icon,
  title,
  text,
  done,
  onPress,
}: {
  icon: IconName;
  title: string;
  text: string;
  done: boolean;
  onPress: () => void;
}) {
  return (
    <View style={styles.step}>
      <Icon name={icon} size={20} color={done ? colors.positive : colors.mute} />
      <View style={{ flex: 1 }}>
        <Text style={type.headline}>{title}</Text>
        <Text style={type.caption}>{text}</Text>
      </View>
      {done ? (
        <View style={styles.done}>
          <Icon name="check" size={14} color={colors.positive} />
          <Text style={[type.caption, { color: colors.positive }]}>Allowed</Text>
        </View>
      ) : (
        <Pressable
          onPress={onPress}
          style={({ pressed }) => [styles.allow, pressed && { opacity: 0.8 }]}
          accessibilityRole="button"
        >
          <Text style={[type.button, { color: colors.onPrimary, fontSize: 14 }]}>Allow</Text>
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  scrim: { flex: 1, backgroundColor: 'rgba(0,0,0,0.6)' },
  sheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: radius.lg * 1.5,
    borderTopRightRadius: radius.lg * 1.5,
    paddingHorizontal: space.xl,
    paddingTop: space.sm,
    gap: space.md,
  },
  grabber: {
    alignSelf: 'center',
    width: 36,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.hairline,
    marginBottom: space.sm,
  },
  icon: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  list: {
    backgroundColor: colors.surfaceRaised,
    borderRadius: radius.lg,
    paddingHorizontal: space.lg,
  },
  step: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    paddingVertical: space.md,
    minHeight: 64,
  },
  allow: {
    backgroundColor: colors.primary,
    borderRadius: radius.md,
    paddingHorizontal: space.lg,
    paddingVertical: space.sm,
  },
  done: { flexDirection: 'row', alignItems: 'center', gap: 4 },
});
