import { useRouter } from 'expo-router';
import { Alert, ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button, EmptyState, Favicon, IconButton, Row, ScreenHeader, Section } from '@/components/ui';
import { hostOf, useQuickLinks, type QuickLink } from '@/lib/links';
import { colors, space } from '@/theme';

export default function Links() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { links, remove } = useQuickLinks();

  const open = (l: QuickLink) => router.push({ pathname: '/web', params: { url: l.url, title: l.title } });
  const add = () => router.push('/link');
  const manage = (l: QuickLink) =>
    Alert.alert(l.title, hostOf(l.url), [
      { text: 'Edit', onPress: () => router.push({ pathname: '/link', params: { id: l.id } }) },
      { text: 'Delete', style: 'destructive', onPress: () => remove(l.id) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  return (
    <View style={{ flex: 1, backgroundColor: colors.canvas, paddingTop: insets.top }}>
      <ScreenHeader
        title="Links"
        subtitle={links.length ? `${links.length} saved` : undefined}
        actions={<IconButton name="plus" label="Add link" onPress={add} />}
      />
      {links.length === 0 ? (
        <EmptyState
          icon="link"
          title="No links yet"
          body="Save the sites you check often. They open right here, signed in."
          action={<Button label="Add a link" icon="plus" onPress={add} />}
        />
      ) : (
        <ScrollView contentContainerStyle={{ paddingBottom: space['3xl'] }}>
          <Section footer="Hold a link to edit or delete it.">
            {links.map((l) => (
              <Row
                key={l.id}
                title={l.title}
                subtitle={hostOf(l.url)}
                leading={<Favicon url={l.url} label={l.title} />}
                chevron
                onPress={() => open(l)}
                onLongPress={() => manage(l)}
              />
            ))}
          </Section>
        </ScrollView>
      )}
    </View>
  );
}
