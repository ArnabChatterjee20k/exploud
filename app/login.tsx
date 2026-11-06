import { useState } from 'react';
import { Image, KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, Field } from '@/components/ui';
import { useSession } from '@/lib/session';
import { colors, radius, space, type } from '@/theme';

export default function Login() {
  const insets = useSafeAreaInsets();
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
    <KeyboardAvoidingView behavior="height" style={{ flex: 1, backgroundColor: colors.canvas }}>
      <ScrollView
        contentContainerStyle={[styles.body, { paddingTop: insets.top + space['4xl'], paddingBottom: insets.bottom + space['2xl'] }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.brand}>
          <View style={styles.mark}>
            <Image source={require('../assets/splash-icon.png')} style={{ width: 52, height: 52 }} />
          </View>
          <Text style={type.largeTitle}>Exploud</Text>
          <Text style={[type.body, { color: colors.mute }]}>Pings from your CI runs and agents, opened right where you are.</Text>
        </View>

        <View style={{ gap: space.lg }}>
          <Field
            label="Email"
            placeholder="you@example.com"
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            returnKeyType="next"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            label="Password"
            placeholder={mode === 'in' ? 'Your password' : 'At least 8 characters'}
            secureTextEntry
            autoComplete={mode === 'in' ? 'current-password' : 'new-password'}
            returnKeyType="go"
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
          />
          {error ? <Text style={[type.callout, { color: colors.danger }]}>{error}</Text> : null}
          <Button
            label={mode === 'in' ? 'Sign in' : 'Create account'}
            busy={busy}
            disabled={!email.trim() || !password}
            onPress={submit}
          />
        </View>

        <Pressable onPress={() => setMode(mode === 'in' ? 'up' : 'in')} hitSlop={10} style={{ alignSelf: 'center' }}>
          <Text style={[type.callout, { color: colors.mute }]}>
            {mode === 'in' ? 'New here? ' : 'Have an account? '}
            <Text style={{ color: colors.ink }}>{mode === 'in' ? 'Create an account' : 'Sign in'}</Text>
          </Text>
        </Pressable>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  body: { flexGrow: 1, paddingHorizontal: space['2xl'], gap: space['3xl'] },
  brand: { gap: space.sm },
  mark: {
    width: 72,
    height: 72,
    borderRadius: radius.lg,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: space.md,
  },
});
