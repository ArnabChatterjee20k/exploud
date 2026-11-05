import { useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PushBackgroundStatus } from 'react-native-appwrite';
import { Card, Divider, Eyebrow, Pill } from '@/components/ui';
import { push } from '@/lib/appwrite';
import { useSession } from '@/lib/session';
import { colors, fonts, space, type } from '@/theme';

/**
 * Background delivery health. Background mode only: punctuality comes from exact alarms and the
 * battery-optimisation exemption, both asked for from a button press as the docs require.
 */
export default function Settings() {
  const { user, signOut } = useSession();
  const [status, setStatus] = useState<PushBackgroundStatus | null>(null);

  const refresh = useCallback(() => {
    push.backgroundStatus().then(setStatus, () => setStatus(null));
  }, []);
  useFocusEffect(refresh); // re-check after returning from the system settings screens

  return (
    <ScrollView style={{ backgroundColor: colors.canvas }} contentContainerStyle={{ padding: space.xl, gap: space.xl }}>
      <Card style={{ gap: space.md }}>
        <Eyebrow>Background delivery</Eyebrow>
        {status ? (
          <>
            <View style={styles.verdict}>
              <View style={[styles.dot, { backgroundColor: status.bestEffort ? colors.sunset : colors.breeze }]} />
              <Text style={type.displayXs}>{status.bestEffort ? 'Best effort' : 'Punctual'}</Text>
            </View>
            <Text style={type.bodySm}>
              {status.bestEffort
                ? 'Pings may arrive late, or only when you open the app.'
                : 'Pings arrive within about a minute while the device is awake.'}
            </Text>
            <Divider />
            <Row label="Exact alarms" ok={status.exactAlarms} />
            <Row label="Battery optimisation exempt" ok={status.ignoringBatteryOptimizations} />
            <Row label="Background usage allowed" ok={!status.backgroundRestricted} />
            <View style={styles.actions}>
              {!status.exactAlarms ? (
                <Pill size="sm" label="Allow exact alarms" onPress={() => push.requestExactAlarms().then(refresh)} />
              ) : null}
              {!status.ignoringBatteryOptimizations ? (
                <Pill size="sm" label="Exempt from battery saver" onPress={() => push.requestIgnoreBatteryOptimizations().then(refresh)} />
              ) : null}
            </View>
            <Text style={[type.bodySm, { color: colors.mute }]}>
              In Doze (screen off, idle) Android batches wake-ups, so a ping can take up to about 9 minutes.
            </Text>
          </>
        ) : (
          <Text style={type.bodySm}>Status unavailable. It needs the Android dev build.</Text>
        )}
      </Card>

      <Card style={{ gap: space.md }}>
        <Eyebrow>Account</Eyebrow>
        <Text style={type.bodyMd}>{user?.email}</Text>
        <View style={{ gap: space.xs }}>
          <Eyebrow small>User ID · OWNER_USER_ID on notify</Eyebrow>
          <Text style={[type.bodySm, { fontFamily: fonts.mono, color: colors.ink }]} selectable>
            {user?.$id}
          </Text>
        </View>
        <View style={styles.actions}>
          <Pill size="sm" label="Sign out" onPress={signOut} />
        </View>
      </Card>
    </ScrollView>
  );
}

function Row({ label, ok }: { label: string; ok: boolean }) {
  return (
    <View style={styles.row}>
      <Text style={type.bodySm}>{label}</Text>
      <Eyebrow small color={ok ? colors.ink : colors.mute}>
        {ok ? 'Yes' : 'No'}
      </Eyebrow>
    </View>
  );
}

const styles = StyleSheet.create({
  verdict: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  dot: { width: 8, height: 8, borderRadius: 9999 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  actions: { flexDirection: 'row', flexWrap: 'wrap', gap: space.sm },
});
