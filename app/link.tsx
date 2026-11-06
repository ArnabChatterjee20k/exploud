import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { ID } from 'react-native-appwrite';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Favicon, Field } from '@/components/ui';
import { hostOf, normalizeUrl, useQuickLinks } from '@/lib/links';
import { colors, radius, space, type } from '@/theme';

/** Add a link, or edit one when opened with ?id=. */
export default function LinkEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { get, save } = useQuickLinks();
  const existing = id ? get(id) : undefined;

  const [url, setUrl] = useState(existing?.url ?? '');
  const [title, setTitle] = useState(existing?.title ?? '');
  const [error, setError] = useState<string | null>(null);
  const normalized = normalizeUrl(url);

  const submit = () => {
    if (!normalized) return setError('Enter a web address, like example.com');
    save({ id: existing?.id ?? ID.unique(), title: title.trim() || hostOf(normalized), url: normalized });
    router.back();
  };

  return (
    <KeyboardAvoidingView behavior="height" style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.bar}>
        <HeaderAction label="Cancel" onPress={() => router.back()} />
        <Text style={type.headline}>{existing ? 'Edit link' : 'New link'}</Text>
        <HeaderAction label="Save" strong disabled={!normalized} onPress={submit} />
      </View>
      <ScrollView contentContainerStyle={styles.body} keyboardShouldPersistTaps="handled">
        <Field
          label="Address"
          placeholder="arnabchatterjee20k.github.io/openassets"
          autoCapitalize="none"
          autoCorrect={false}
          keyboardType="url"
          autoFocus={!existing}
          returnKeyType="next"
          value={url}
          onChangeText={(t) => {
            setUrl(t);
            setError(null);
          }}
        />
        <Field label="Name" placeholder={normalized ? hostOf(normalized) : 'Optional'} value={title} onChangeText={setTitle} returnKeyType="done" onSubmitEditing={submit} />
        {error ? <Text style={[type.callout, { color: colors.danger }]}>{error}</Text> : null}
        {normalized ? (
          <View style={styles.preview}>
            <Favicon url={normalized} label={title || hostOf(normalized)} size={40} />
            <View style={{ flex: 1 }}>
              <Text style={type.headline} numberOfLines={1}>
                {title.trim() || hostOf(normalized)}
              </Text>
              <Text style={type.caption} numberOfLines={1}>
                {normalized}
              </Text>
            </View>
          </View>
        ) : null}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function HeaderAction({ label, onPress, strong, disabled }: { label: string; onPress: () => void; strong?: boolean; disabled?: boolean }) {
  return (
    <Pressable onPress={onPress} disabled={disabled} hitSlop={10} style={{ minWidth: 64, alignItems: strong ? 'flex-end' : 'flex-start' }}>
      <Text style={[type.button, { color: strong ? colors.accent : colors.body }, disabled && { opacity: 0.35 }]}>{label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    height: 52,
    paddingHorizontal: space.xl,
    borderBottomWidth: StyleSheet.hairlineWidth,
    borderBottomColor: colors.hairline,
  },
  body: { padding: space.xl, gap: space.xl },
  preview: { flexDirection: 'row', alignItems: 'center', gap: space.md, padding: space.lg, borderRadius: radius.lg, backgroundColor: colors.surface },
});
