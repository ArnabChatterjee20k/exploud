import { useLocalSearchParams, useRouter } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BackHandler, Linking, Share, StyleSheet, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView, type WebViewNavigation } from 'react-native-webview';
import { Icon, IconButton } from '@/components/ui';
import { hostOf } from '@/lib/links';
import { colors, space, type } from '@/theme';

// react-native-webview 14 types default the generic to `undefined`, which makes props `never` under strict TS.
const Browser = WebView<{}>;
type Browser = WebView<{}>;

type Nav = Pick<WebViewNavigation, 'canGoBack' | 'canGoForward' | 'url' | 'title' | 'loading'>;

export default function Web() {
  const { url, title } = useLocalSearchParams<{ url: string; title?: string }>();
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const ref = useRef<Browser>(null);
  const [nav, setNav] = useState<Nav>({ canGoBack: false, canGoForward: false, url, title: title ?? '', loading: true });
  const [progress, setProgress] = useState(0);

  // Android back walks the page history before leaving the screen.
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

  const onNav = useCallback(
    (n: WebViewNavigation) =>
      setNav({ canGoBack: n.canGoBack, canGoForward: n.canGoForward, url: n.url, title: n.title, loading: n.loading }),
    [],
  );

  const secure = nav.url.startsWith('https://');
  const pageTitle = nav.title && !nav.title.startsWith('http') ? nav.title : title || hostOf(nav.url);

  return (
    <View style={[styles.root, { paddingTop: insets.top }]}>
      <View style={styles.topBar}>
        <IconButton name="x" label="Close" onPress={() => router.back()} />
        <View style={styles.titleBlock}>
          <Text style={type.headline} numberOfLines={1}>
            {pageTitle}
          </Text>
          <View style={styles.hostRow}>
            {secure ? <Icon name="lock" size={11} color={colors.mute} /> : null}
            <Text style={type.caption} numberOfLines={1}>
              {hostOf(nav.url)}
            </Text>
          </View>
        </View>
        <View style={{ width: 44 }} />
      </View>
      <View style={styles.progressTrack}>
        {progress < 1 ? <View style={[styles.progress, { width: `${Math.max(progress, 0.08) * 100}%` }]} /> : null}
      </View>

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

      <View style={[styles.toolbar, { paddingBottom: Math.max(insets.bottom, space.sm) }]}>
        <IconButton name="chevron-left" label="Back" disabled={!nav.canGoBack} onPress={() => ref.current?.goBack()} />
        <IconButton name="chevron-right" label="Forward" disabled={!nav.canGoForward} onPress={() => ref.current?.goForward()} />
        {nav.loading ? (
          <IconButton name="x-circle" label="Stop loading" onPress={() => ref.current?.stopLoading()} />
        ) : (
          <IconButton name="rotate-cw" label="Reload" onPress={() => ref.current?.reload()} />
        )}
        <IconButton name="share" label="Share" onPress={() => Share.share({ message: nav.url, url: nav.url }).catch(() => {})} />
        <IconButton name="external-link" label="Open in browser" onPress={() => Linking.openURL(nav.url).catch(() => {})} />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.canvas },
  topBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: space.xs, height: 52 },
  titleBlock: { flex: 1, alignItems: 'center', paddingHorizontal: space.sm },
  hostRow: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 1 },
  progressTrack: { height: 2, backgroundColor: colors.canvas },
  progress: { height: 2, backgroundColor: colors.accent },
  toolbar: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    alignItems: 'center',
    paddingTop: space.xs,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: colors.hairline,
    backgroundColor: colors.canvas,
  },
});
