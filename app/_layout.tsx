import '@/lib/appwrite'; // URL polyfill must load before the SDK
import { Stack, useRootNavigationState, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { push } from '@/lib/appwrite';
import { inboxChanged, markRead } from '@/lib/inbox';
import { asExploudData, startPush, type Envelope, type ExploudData } from '@/lib/push';
import { SessionProvider, useSession } from '@/lib/session';
import { Toast } from '@/components/Toast';
import { colors, fonts } from '@/theme';

export default function RootLayout() {
  return (
    <SessionProvider>
      <StatusBar style="light" />
      <Root />
    </SessionProvider>
  );
}

function Root() {
  const { user, loading } = useSession();
  const router = useRouter();
  const navReady = !!useRootNavigationState()?.key;
  const [toast, setToast] = useState<Envelope | null>(null);
  const handledInitial = useRef(false);

  const open = (data: ExploudData | null) => {
    if (!data) return;
    if (data.notificationId) markRead(data.notificationId).then(inboxChanged.emit, () => {});
    if (data.url) router.push({ pathname: '/web', params: { url: data.url, title: data.source ?? '' } });
    else router.push('/inbox');
  };

  useEffect(() => {
    if (!user || !navReady) return;

    startPush((envelope) => {
      // Arrives here only while the app is on screen; in the background the SDK posts the notification.
      inboxChanged.emit();
      setToast(envelope);
    }).catch((e) => console.warn('[exploud] push subscribe failed', e));

    // The tap that launched the app is reported once, so read it once.
    if (!handledInitial.current) {
      handledInitial.current = true;
      push.getInitialNotification().then((o) => open(asExploudData(o)), () => {});
    }

    const stop = push.onNotificationOpened((o) => open(asExploudData(o)));
    return stop;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?.$id, navReady]);

  if (loading) {
    return (
      <View style={{ flex: 1, backgroundColor: colors.canvas, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={colors.ink} />
      </View>
    );
  }

  return (
    <>
      <Stack
        screenOptions={{
          headerStyle: { backgroundColor: colors.canvas },
          headerTintColor: colors.ink,
          headerTitleStyle: { fontFamily: fonts.sans, fontWeight: '400' },
          headerShadowVisible: false,
          contentStyle: { backgroundColor: colors.canvas },
        }}
      >
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="index" options={{ headerShown: false }} />
          <Stack.Screen name="web" options={{ title: '' }} />
          <Stack.Screen name="inbox" options={{ title: 'Inbox' }} />
          <Stack.Screen name="settings" options={{ title: 'Settings' }} />
          <Stack.Screen name="link" options={{ presentation: 'modal', title: '' }} />
        </Stack.Protected>
        <Stack.Protected guard={!user}>
          <Stack.Screen name="login" options={{ headerShown: false }} />
        </Stack.Protected>
      </Stack>
      <Toast
        envelope={toast}
        onPress={() => {
          open(toast?.data ?? null);
          setToast(null);
        }}
        onHide={() => setToast(null)}
      />
    </>
  );
}
