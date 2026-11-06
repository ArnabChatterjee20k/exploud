import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Icon, IconButton } from '@/components/ui';
import { approveAgent, getAgent, isExpired, removeAgent, timeAgo, type Agent } from '@/lib/agents';
import { colors, fonts, radius, space, type } from '@/theme';

type State =
  | { kind: 'loading' }
  | { kind: 'gone' }
  | { kind: 'request'; agent: Agent }
  | { kind: 'done'; agent: Agent; approved: boolean };

/** Approve or deny an agent's pair request (opened from its push, or from Settings > Agents). */
export default function Pair() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const [state, setState] = useState<State>({ kind: 'loading' });
  const [busy, setBusy] = useState<'approve' | 'deny' | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    getAgent(id).then(
      (agent) => setState(isExpired(agent) ? { kind: 'gone' } : agent.status === 'pending' ? { kind: 'request', agent } : { kind: 'done', agent, approved: true }),
      () => setState({ kind: 'gone' }),
    );
  }, [id]);

  const act = async (approve: boolean) => {
    if (state.kind !== 'request') return;
    setBusy(approve ? 'approve' : 'deny');
    setError(null);
    try {
      await (approve ? approveAgent(state.agent.$id) : removeAgent(state.agent.$id));
      setState({ kind: 'done', agent: state.agent, approved: approve });
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Something went wrong');
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={[styles.root, { paddingTop: insets.top, paddingBottom: Math.max(insets.bottom, space.lg) }]}>
      <View style={styles.bar}>
        <IconButton name="x" label="Close" onPress={() => router.back()} />
      </View>

      {state.kind === 'loading' ? (
        <ActivityIndicator color={colors.ink} style={{ flex: 1 }} />
      ) : state.kind === 'gone' ? (
        <Body icon="slash" title="Request not found" text="It was denied, it expired, or it was already handled. The agent can ask to pair again." />
      ) : state.kind === 'done' ? (
        state.approved ? (
          <Body
            icon="check"
            tint={colors.positive}
            title={`${state.agent.name} is paired`}
            text="It picks up its token on its next check and can then ping you. Revoke it any time in Settings."
          />
        ) : (
          <Body icon="slash" title="Request denied" text={`${state.agent.name} can't send you pings.`} />
        )
      ) : (
        <>
          <View style={styles.body}>
            <View style={styles.icon}>
              <Icon name="terminal" size={26} color={colors.accent} />
            </View>
            <Text style={type.label}>Pair request</Text>
            <Text style={[type.largeTitle, { textAlign: 'center' }]}>{state.agent.name}</Text>
            <Text style={[type.callout, styles.center]}>wants to send you pings</Text>

            <View style={styles.codeBox}>
              <Text style={styles.code}>{state.agent.code}</Text>
            </View>
            <Text style={[type.callout, styles.center]}>
              Approve only if this matches the code your agent printed. Anyone with the function's address can ask.
            </Text>
            <Text style={type.caption}>
              Requested {timeAgo(state.agent.$createdAt)}
              {state.agent.expiresAt ? ` · expires in ${Math.max(1, Math.ceil((Date.parse(state.agent.expiresAt) - Date.now()) / 60000))} min` : ''}
            </Text>
            {error ? <Text style={[type.callout, { color: colors.danger }]}>{error}</Text> : null}
          </View>
          <View style={styles.actions}>
            <Button label="Approve" icon="check" busy={busy === 'approve'} disabled={!!busy} onPress={() => act(true)} />
            <Button label="Deny" variant="destructive" busy={busy === 'deny'} disabled={!!busy} onPress={() => act(false)} />
          </View>
        </>
      )}

      {state.kind === 'gone' || state.kind === 'done' ? (
        <View style={styles.actions}>
          <Button label="Done" variant="secondary" onPress={() => router.back()} />
        </View>
      ) : null}
    </View>
  );
}

function Body({ icon, title, text, tint = colors.mute }: { icon: 'check' | 'slash'; title: string; text: string; tint?: string }) {
  return (
    <View style={styles.body}>
      <View style={[styles.icon, { backgroundColor: colors.surface }]}>
        <Icon name={icon} size={26} color={tint} />
      </View>
      <Text style={[type.title, { textAlign: 'center' }]}>{title}</Text>
      <Text style={[type.callout, styles.center]}>{text}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  bar: { flexDirection: 'row', paddingHorizontal: space.xs, height: 52, alignItems: 'center' },
  body: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.sm, paddingHorizontal: space['2xl'] },
  icon: {
    width: 64,
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.accentSoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.md,
  },
  center: { color: colors.mute, textAlign: 'center' },
  codeBox: {
    marginVertical: space.lg,
    paddingVertical: space.lg,
    paddingHorizontal: space['2xl'],
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    borderWidth: StyleSheet.hairlineWidth,
    borderColor: colors.hairline,
  },
  code: { fontFamily: fonts.mono, fontSize: 34, letterSpacing: 8, color: colors.ink },
  actions: { gap: space.sm, paddingHorizontal: space.lg },
});
