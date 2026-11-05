import { Tabs } from 'expo-router';
import { Icon } from '@/shared/ui/Icon';
import { colors } from '@/shared/theme/tokens';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

export default function TabLayout() {
  const insets = useSafeAreaInsets();
  return (
    <Tabs
      safeAreaInsets={insets}
      screenOptions={({ route }) => ({
        headerShown: false,
        // Brand orange for active tab — owns the identity
        tabBarActiveTintColor: colors.accent,
        tabBarInactiveTintColor: colors.inkMuted,
        tabBarLabelPosition: 'below-icon',
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          borderTopWidth: 1,
          height: 64 + insets.bottom,
          paddingTop: 8,
          paddingBottom: insets.bottom + 8,
          paddingLeft: insets.left + 8,
          paddingRight: insets.right + 8,
        },
        tabBarItemStyle: { minHeight: 48, paddingHorizontal: 4 },
        tabBarLabelStyle: { fontSize: 11, letterSpacing: 0.3, fontWeight: '500' },
        tabBarIcon: ({ color }) => (
          <Icon
            name={
              route.name as
                'today' | 'work-orders' | 'notifications' | 'profile'
            }
            color={color}
          />
        ),
      })}
    >
      <Tabs.Screen name="today" options={{ title: 'Today' }} />
      <Tabs.Screen name="work-orders" options={{ title: 'Work Orders' }} />
      <Tabs.Screen name="notifications" options={{ title: 'Notifications' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profile' }} />
    </Tabs>
  );
}
