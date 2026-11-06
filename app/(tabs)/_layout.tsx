import { Tabs } from 'expo-router';
import type { ColorValue } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { DeliveryPrompt } from '@/components/DeliveryPrompt';
import { Icon, type IconName } from '@/components/ui';
import { useUnreadCount } from '@/lib/useUnreadCount';
import { colors, fonts } from '@/theme';

const tabIcon =
  (name: IconName) =>
  ({ color }: { color: ColorValue }) => <Icon name={name} size={22} color={String(color)} />;

export default function TabsLayout() {
  const unread = useUnreadCount();
  const insets = useSafeAreaInsets();
  return (
    <>
      <DeliveryPrompt />
      <Tabs
        screenOptions={{
          headerShown: false,
          sceneStyle: { backgroundColor: colors.canvas },
          tabBarActiveTintColor: colors.ink,
          tabBarInactiveTintColor: colors.mute,
          tabBarLabelStyle: { fontFamily: fonts.medium, fontSize: 11 },
          tabBarStyle: {
            backgroundColor: colors.canvas,
            borderTopColor: colors.hairline,
            height: 60 + insets.bottom,
            paddingTop: 6,
            paddingBottom: insets.bottom + 6,
          },
          tabBarBadgeStyle: {
            backgroundColor: colors.accent,
            color: colors.onPrimary,
            fontFamily: fonts.semibold,
            fontSize: 10,
          },
        }}
      >
        <Tabs.Screen name="index" options={{ title: 'Links', tabBarIcon: tabIcon('globe') }} />
        <Tabs.Screen
          name="inbox"
          options={{
            title: 'Inbox',
            tabBarIcon: tabIcon('inbox'),
            tabBarBadge: unread > 0 ? (unread > 99 ? '99+' : unread) : undefined,
          }}
        />
        <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings') }} />
      </Tabs>
    </>
  );
}
