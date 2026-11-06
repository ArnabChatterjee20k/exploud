import { Stack, useLocalSearchParams } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, StyleSheet, Text, View } from 'react-native';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { Eyebrow, Pill } from '@/components/ui';
import { hostOf } from '@/lib/links';
import { colors, space, type } from '@/theme';

// react-native-webview 14 types default the generic to `undefined`, which makes props `never` under strict TS.
const Browser = WebView<{}>;
type Browser = WebView<{}>;

export default function Web() {
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();
  const ref = useRef<Browser>(null);
  const [nav, setNav] = useState<Pick<WebViewNavigation, 'canGoBack' | 'url' | 'title'>>({
    canGoBack: false,
    url,
    title: title ?? '',
  });
  const [progress, setProgress] = useState(0);

  // Android back button walks the page history before leaving the screen.
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (nav.canGoBack) {
        ref.current?.goBack();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [nav.canGoBack]);

  const onNav = useCallback((n: WebViewNavigation) => setNav({ canGoBack: n.canGoBack, url: n.url, title: n.title }), []);

  return (
    <View style={styles.root}>
      <Stack.Screen
        options={{
          headerTitle: () => (
            <View style={{ maxWidth: 190 }}>
              <Text style={type.bodyMd} numberOfLines={1}>
                {nav.title || title || hostOf(nav.url)}
              </Text>
              <Eyebrow small>{hostOf(nav.url)}</Eyebrow>
            </View>
          ),
          headerRight: () => (
            <View style={styles.actions}>
              <Pill size="sm" label="Reload" onPress={() => ref.current?.reload()} />
              <Pill size="sm" label="Open" onPress={() => Linking.openURL(nav.url)} />
            </View>
          ),
        }}
      />
      {progress < 1 ? <View style={[styles.progress, { width: `${Math.max(progress, 0.05) * 100}%` }]} /> : null}
      <Browser
        ref={ref}
        source={{ uri: url }}
        style={{ backgroundColor: colors.canvas }}
        onNavigationStateChange={onNav}
        onLoadProgress={(e: { nativeEvent: { progress: number } }) => setProgress(e.nativeEvent.progress)}
        // target=_blank links open in this view instead of being dropped.
        setSupportMultipleWindows={false}
        // Keep third-party cookies off (the Android default). The WebView shares the app's cookie jar,
        // so a page on another site calling this Appwrite project (openfeed creates an anonymous
        // session) would otherwise overwrite the app's session cookie and stop background push.
        thirdPartyCookiesEnabled={false}
        domStorageEnabled
        allowsFullscreenVideo
        mediaPlaybackRequiresUserAction={false}
        // Non-web links (mailto:, intent:, market:) go to the system.
        originWhitelist={['http://*', 'https://*', 'about:*', 'data:*', 'blob:*']}
        onShouldStartLoadWithRequest={(req: { url: string }) => {
          if (/^(https?|about|data|blob):/i.test(req.url)) return true;
          Linking.openURL(req.url).catch(() => {});
          return false;
        }}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  actions: { flexDirection: 'row', gap: space.sm },
  progress: { height: 1, backgroundColor: colors.ink },
});
