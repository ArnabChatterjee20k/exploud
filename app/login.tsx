import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, StyleSheet, Text, View } from 'react-native';
import { Card, Eyebrow, Field, Pill } from '@/components/ui';
import { useSession } from '@/lib/session';
import { colors, space, type } from '@/theme';

export default function Login() {
  const { signIn, signUp } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [mode, setMode] = useState<'in' | 'up'>('in');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const submit = async () => {
    setBusy(true);
    setError(null);
    try {
      await (mode === 'in' ? signIn : signUp)(email.trim(), password);
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <KeyboardAvoidingView behavior="height" style={styles.root}>
      <View style={styles.hero}>
        <Eyebrow>Exploud</Eyebrow>
        <Text style={type.displayMd}>Pings from CI and agents.</Text>
        <Text style={type.bodyLg}>Tap one and the page opens right here.</Text>
      </View>
      <Card style={{ backgroundColor: colors.canvasSoft, gap: space.md }}>
        <Eyebrow small>{mode === 'in' ? 'Sign in' : 'Create account'}</Eyebrow>
        <Field placeholder="Email" autoCapitalize="none" keyboardType="email-address" value={email} onChangeText={setEmail} />
        <Field placeholder="Password" secureTextEntry value={password} onChangeText={setPassword} onSubmitEditing={submit} />
        {error ? <Text style={[type.bodySm, { color: colors.sunset }]}>{error}</Text> : null}
        <Pill variant="primary" label={mode === 'in' ? 'Sign in' : 'Create account'} busy={busy} onPress={submit} />
        <Pressable onPress={() => setMode(mode === 'in' ? 'up' : 'in')} hitSlop={8}>
          <Text style={[type.bodySm, { color: colors.mute, textAlign: 'center' }]}>
            {mode === 'in' ? 'No account yet? Create one' : 'Have an account? Sign in'}
          </Text>
        </Pressable>
      </Card>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas, justifyContent: 'center', padding: space.xl, gap: space['2xl'] },
  hero: { gap: space.md },
});
