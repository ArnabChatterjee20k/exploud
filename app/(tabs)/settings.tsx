import * as Clipboard from 'expo-clipboard';
import Constants from 'expo-constants';
import { useFocusEffect, useRouter } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { Alert, AppState, ScrollView, StyleSheet, Text, View } from 'react-native';
import type { PushBackgroundStatus } from 'react-native-appwrite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Dot, Icon, Row, ScreenHeader, Section } from '@/components/ui';
import { push } from '@/lib/appwrite';
import { listAgents, removeAgent, timeAgo, type Agent } from '@/lib/agents';
import { useSession } from '@/lib/session';
import { colors, radius, space, type } from '@/theme';

/**
 * Background delivery health and the account. Delivery runs in background mode only, so how
 * punctual it is depends on exact alarms and the battery-optimisation exemption, which the
 * user grants from here (the SDK never prompts on its own).
 */
export default function Settings() {
  const insets = useSafeAreaInsets();
  const { user, signOut } = useSession();
  const router = useRouter();
  const [status, setStatus] = useState<PushBackgroundStatus | null>(null);
  const [agents, setAgents] = useState<Agent[] | null>(null);

  const refresh = useCallback(() => {
    push.backgroundStatus().then(
      (st) => {
        if (__DEV__ && st) {
          console.log(
            `[exploud] status: exact=${st.exactAlarms} battery=${st.ignoringBatteryOptimizations} restricted=${st.backgroundRestricted} bestEffort=${st.bestEffort}`,
          );
        }
        setStatus(st);
      },
      () => setStatus(null),
    );
    listAgents().then(setAgents, () => setAgents(null));
  }, []);
  useFocusEffect(refresh);
  // The permission screens are other apps' activities, so re-check when we come back.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => state === 'active' && refresh());
    return () => sub.remove();
  }, [refresh]);

  const confirmSignOut = () =>
    Alert.alert('Sign out?', 'Pings stop arriving on this device until you sign in again.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Sign out', style: 'destructive', onPress: signOut },
    ]);

  const confirmRevoke = (agent: Agent) =>
    Alert.alert(`Revoke ${agent.name}?`, 'Its token stops working right away. It can ask to pair again.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Revoke',
        style: 'destructive',
        onPress: () => removeAgent(agent.$id).then(refresh, (e) => Alert.alert('Could not revoke', e.message)),
      },
    ]);

  const punctual = status && !status.bestEffort;

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top }}>
      <ScreenHeader title="Settings" />
      <ScrollView contentContainerStyle={{ paddingBottom: space['3xl'] }}>
        {status ? (
          <View style={styles.status}>
            <View style={[styles.statusIcon, { backgroundColor: punctual ? 'rgba(94,194,127,0.14)' : colors.accentSoft }]}>
              <Icon name={punctual ? 'zap' : 'clock'} size={20} color={punctual ? colors.positive : colors.accent} />
            </View>
            <View style={{ flex: 1 }}>
              <Text style={type.headline}>{punctual ? 'Pings arrive on time' : 'Pings may be delayed'}</Text>
              <Text style={[type.callout, { color: colors.mute }]}>
                {punctual
                  ? 'Within about a minute while the phone is awake.'
                  : 'Allow exact alarms below so pings arrive within a minute.'}
              </Text>
            </View>
          </View>
        ) : null}

        <Section
          label="Delivery"
          footer="When the screen is off and the phone is idle, Android batches wake-ups, so a ping can take up to about 9 minutes."
        >
          <Row
            title="Exact alarms"
            subtitle="Wake up on time to fetch pings"
            leading={<Icon name="clock" size={20} color={colors.mute} />}
            trailing={status ? <Status ok={status.exactAlarms} /> : undefined}
            chevron={!!status && !status.exactAlarms}
            onPress={status && !status.exactAlarms ? () => push.requestExactAlarms().then(refresh) : undefined}
          />
          <Row
            title="Battery usage"
            subtitle="Lift background limits"
            leading={<Icon name="battery-charging" size={20} color={colors.mute} />}
            trailing={status ? <Status ok={status.ignoringBatteryOptimizations} okLabel="Unrestricted" offLabel="Optimised" /> : undefined}
            chevron={!!status && !status.ignoringBatteryOptimizations}
            onPress={
              status && !status.ignoringBatteryOptimizations
                ? () => push.requestIgnoreBatteryOptimizations().then(refresh)
                : undefined
            }
          />
          {status?.backgroundRestricted ? (
            <Row
              title="Background usage is restricted"
              subtitle="Choose Unrestricted in the app's battery settings"
              leading={<Icon name="alert-triangle" size={20} color={colors.accent} />}
            />
          ) : null}
        </Section>

        <Section
          label="Agents"
          footer="Agents and scripts ask to pair with POST /pair on the notify function; you approve them here or from the ping. Each gets its own token."
        >
          {agents && agents.length > 0 ? (
            agents.map((a) =>
              a.status === 'active' ? (
                <Row
                  key={a.$id}
                  title={a.name}
                  subtitle={a.lastUsedAt ? `Last ping ${timeAgo(a.lastUsedAt)}` : `Paired ${timeAgo(a.$updatedAt)} · no pings yet`}
                  leading={<Icon name="terminal" size={20} color={colors.mute} />}
                  trailing={<Text style={[type.callout, { color: colors.danger }]}>Revoke</Text>}
                  onPress={() => confirmRevoke(a)}
                />
              ) : (
                <Row
                  key={a.$id}
                  title={a.name}
                  subtitle={a.status === 'pending' ? `Wants to pair · code ${a.code}` : 'Approved · waiting for the agent'}
                  leading={<Icon name="terminal" size={20} color={a.status === 'pending' ? colors.accent : colors.mute} />}
                  trailing={a.status === 'pending' ? <Dot /> : undefined}
                  chevron
                  onPress={() => (a.status === 'pending' ? router.push({ pathname: '/pair', params: { id: a.$id } }) : confirmRevoke(a))}
                />
              ),
            )
          ) : (
            <Row
              title={agents ? 'No agents paired' : 'Agents unavailable'}
              subtitle={agents ? 'Pair requests show up here' : 'Open Settings again in a moment'}
              leading={<Icon name="terminal" size={20} color={colors.faint} />}
            />
          )}
        </Section>

        <Section label="Account" footer="Tap the user ID to copy it. The notify function sends pings to this user.">
          <Row title={user?.email ?? 'Signed in'} subtitle="Email" leading={<Icon name="user" size={20} color={colors.mute} />} />
          <Row
            title={user?.$id ?? ''}
            subtitle="User ID"
            leading={<Icon name="hash" size={20} color={colors.mute} />}
            trailing={<Icon name="copy" size={16} color={colors.faint} />}
            onPress={() => user && Clipboard.setStringAsync(user.$id)}
          />
          <Row
            title="Sign out"
            destructive
            leading={<Icon name="log-out" size={20} color={colors.danger} />}
            onPress={confirmSignOut}
          />
        </Section>

        <Section label="About">
          <Row title="Version" value={Constants.expoConfig?.version ?? '-'} />
          <Row title="Push" value="Appwrite Push · background mode" />
        </Section>
      </ScrollView>
    </View>
  );
}

function Status({ ok, okLabel = 'On', offLabel = 'Off' }: { ok: boolean; okLabel?: string; offLabel?: string }) {
  return (
    <View style={styles.pill}>
      <Dot color={ok ? colors.positive : colors.faint} size={6} />
      <Text style={[type.caption, { color: ok ? colors.body : colors.mute }]}>{ok ? okLabel : offLabel}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  status: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.md,
    marginHorizontal: space.lg,
    marginBottom: space['2xl'],
    padding: space.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
  },
  statusIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 6 },
});
