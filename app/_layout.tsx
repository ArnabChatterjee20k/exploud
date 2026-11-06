import '@/lib/appwrite'; // URL polyfill must load before the SDK
import { Stack, usePathname, useRootNavigationState, useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { push } from '@/lib/appwrite';
import { inboxChanged, markRead } from '@/lib/inbox';
import { asExploudData, startPush, type Envelope, type ExploudData } from '@/lib/push';
import { SessionProvider, useSession } from '@/lib/session';
import { Toast } from '@/components/Toast';
import { colors } from '@/theme';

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
  const pathname = usePathname();
  const onInbox = useRef(false);
  onInbox.current = pathname === '/inbox';
  // Pings opened from the system tray. Opening one brings the app forward, the stream then
  // replays the same message, and a toast for it would cover the page it just opened.
  const opened = useRef(new Set<string>());

  const open = (data: ExploudData | null, how: 'opened' | 'launched' | 'toast' = 'toast') => {
    if (!data) return;
    if (__DEV__) console.log(`[exploud] ${how}: ${data.type ?? data.source ?? ''} ${data.pairId ?? data.notificationId ?? ''}`);
    if (data.type === 'pair' && data.pairId) {
      setToast(null);
      router.push({ pathname: '/pair', params: { id: data.pairId } });
      return;
    }
    const id = data.notificationId;
    if (id) {
      opened.current.add(id);
      setToast((t) => (t?.data?.notificationId === id ? null : t));
      markRead(id).then(inboxChanged.emit, () => {});
    }
    if (data.url) router.push({ pathname: '/web', params: { url: data.url, title: data.source ?? '' } });
    else router.push('/inbox');
  };

  useEffect(() => {
    if (!user || !navReady) return;

    startPush((envelope) => {
      // Arrives here only while the app is on screen; in the background the SDK posts the notification.
      if (envelope.data?.type !== 'pair') inboxChanged.emit();
      // On the inbox the new row already shows the ping; elsewhere, a toast announces it.
      const id = envelope.data?.notificationId;
      if (!onInbox.current && !(id && opened.current.has(id))) setToast(envelope);
    }).catch((e) => console.warn('[exploud] push subscribe failed', e));

    // The tap that launched the app is reported once, so read it once.
    if (!handledInitial.current) {
      handledInitial.current = true;
      push.getInitialNotification().then((o) => open(asExploudData(o), 'launched'), () => {});
    }

    const stop = push.onNotificationOpened((o) => open(asExploudData(o), 'opened'));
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
          headerShown: false,
          contentStyle: { backgroundColor: colors.canvas },
          animation: 'slide_from_right',
        }}
      >
        <Stack.Protected guard={!!user}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="web" />
          <Stack.Screen name="link" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
          <Stack.Screen name="pair" options={{ presentation: 'modal', animation: 'slide_from_bottom' }} />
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
