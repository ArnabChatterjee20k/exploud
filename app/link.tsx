import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { ID } from 'react-native-appwrite';
import { Eyebrow, Field, Pill } from '@/components/ui';
import { hostOf, normalizeUrl, useQuickLinks } from '@/lib/links';
import { colors, space, type } from '@/theme';

/** Add a quick link, or edit one when opened with ?id=. */
export default function LinkEditor() {
  const { id } = useLocalSearchParams<{ id?: string }>();
  const router = useRouter();
  const { get, save } = useQuickLinks();
  const existing = id ? get(id) : undefined;

  const [title, setTitle] = useState(existing?.title ?? '');
  const [url, setUrl] = useState(existing?.url ?? '');
  const [error, setError] = useState<string | null>(null);

  const submit = () => {
    const normalized = normalizeUrl(url);
    if (!normalized) return setError('Enter a valid http(s) URL');
    save({ id: existing?.id ?? ID.unique(), title: title.trim() || hostOf(normalized), url: normalized });
    router.back();
  };

  return (
    <View style={styles.root}>
      <Eyebrow>{existing ? 'Edit link' : 'New link'}</Eyebrow>
      <Text style={[type.displaySm, { marginBottom: space.xl }]}>{existing ? existing.title : 'Add a quick link'}</Text>

      <Eyebrow small>URL</Eyebrow>
      <Field
        placeholder="arnabchatterjee20k.github.io/openassets"
        autoCapitalize="none"
        autoCorrect={false}
        keyboardType="url"
        autoFocus={!existing}
        value={url}
        onChangeText={(t) => {
          setUrl(t);
          setError(null);
        }}
      />
      <View style={{ height: space.md }} />
      <Eyebrow small>Name (optional)</Eyebrow>
      <Field placeholder="Open Assets" value={title} onChangeText={setTitle} onSubmitEditing={submit} />
      {error ? <Text style={[type.bodySm, { color: colors.sunset }]}>{error}</Text> : null}
      <View style={styles.actions}>
        <Pill label="Cancel" onPress={() => router.back()} />
        <Pill label={existing ? 'Save' : 'Add link'} variant="primary" onPress={submit} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas, padding: space.xl, gap: space.sm },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: space.sm, marginTop: space.xl },
});
