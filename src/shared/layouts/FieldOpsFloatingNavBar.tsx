import React, { useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  Pressable,
  Modal,
  StyleSheet,
  useWindowDimensions,
} from 'react-native';
import type { EdgeInsets } from 'react-native-safe-area-context';
import { colors } from '@/shared/theme/tokens';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { useRouter } from 'expo-router';

export interface NavRoute {
  key: string;
  name: string;
  params?: Readonly<object | undefined>;
}

export interface FieldOpsFloatingNavBarProps {
  state: {
    index: number;
    routes: readonly NavRoute[];
  };
  descriptors: Record<
    string,
    {
      options: {
        title?: string;
        tabBarButtonTestID?: string;
        [key: string]: unknown;
      };
    }
  >;
  navigation: {
    emit: (event: {
      type: string;
      target: string;
      canPreventDefault?: boolean;
    }) => {
      defaultPrevented: boolean;
    };
    navigate: (name: string, params?: unknown) => void;
  };
  insets: EdgeInsets;
}

// Human-friendly, non-truncating mobile labels
const TAB_LABELS: Record<string, string> = {
  today: 'Today',
  'work-orders': 'Jobs',
  notifications: 'Alerts',
  profile: 'Profile',
};

interface QuickActionItem {
  id: string;
  title: string;
  subtitle: string;
  icon: IconName;
  onPress: (router: ReturnType<typeof useRouter>) => void;
}

const QUICK_ACTIONS: QuickActionItem[] = [
  {
    id: 'sync-status',
    title: 'Offline & Sync Status',
    subtitle: 'Review pending queue and local drafts',
    icon: 'sync',
    onPress: (router) => router.push('/sync-status'),
  },
  {
    id: 'settings',
    title: 'Settings & Workspace',
    subtitle: 'Preferences, account, and sign out',
    icon: 'settings',
    onPress: (router) => router.push('/settings'),
  },
  {
    id: 'organizations',
    title: 'Switch Organization',
    subtitle: 'Change active facility workspace',
    icon: 'building',
    onPress: (router) => router.push('/organizations'),
  },
];

export function FieldOpsFloatingNavBar({
  state,
  descriptors,
  navigation,
  insets,
}: FieldOpsFloatingNavBarProps) {
  const { width } = useWindowDimensions();
  const router = useRouter();
  const [menuOpen, setMenuOpen] = useState(false);

  // Floating dock geometry:
  // On a 360pt phone (OPPO A54), dockWidth = 312pt -> symmetrical 24pt side margins.
  // On wider screens (390-428pt), dockWidth is capped at 336pt and remains centered.
  const dockWidth = Math.min(width - 48, 336);
  const horizontalMargin = Math.max((width - dockWidth) / 2, 24);

  // Position cleanly above system navigation (gesture line or 3-button bar)
  const bottomOffset = insets.bottom > 0 ? insets.bottom + 6 : 18;

  const routes = state.routes;
  const leftRoutes: readonly NavRoute[] = routes.slice(0, 2); // 'today', 'work-orders'
  const rightRoutes: readonly NavRoute[] = routes.slice(2, 4); // 'notifications', 'profile'

  const handleCenterAction = () => {
    // Tapping the central plus button cleanly toggles the Quick Actions menu
    setMenuOpen((prev) => !prev);
  };

  const handleSelectAction = (action: QuickActionItem) => {
    setMenuOpen(false);
    requestAnimationFrame(() => {
      action.onPress(router);
    });
  };

  const renderTab = (route: NavRoute, originalIndex: number) => {
    const isFocused = state.index === originalIndex;
    const descriptor = descriptors[route.key];
    const options = descriptor?.options ?? {};
    const label =
      TAB_LABELS[route.name] ??
      (typeof options.title === 'string' ? options.title : route.name);

    const onPress = () => {
      // If quick action menu is open, tapping a tab dismisses the menu
      if (menuOpen) {
        setMenuOpen(false);
      }

      const event = navigation.emit({
        type: 'tabPress',
        target: route.key,
        canPreventDefault: true,
      });

      if (!isFocused && !event.defaultPrevented) {
        navigation.navigate(route.name);
      }
    };

    const onLongPress = () => {
      navigation.emit({
        type: 'tabLongPress',
        target: route.key,
      });
    };

    const iconColor = isFocused ? '#FFFFFF' : '#94A3B8';
    const textColor = isFocused ? '#FFFFFF' : '#94A3B8';

    return (
      <TouchableOpacity
        key={route.key}
        accessibilityRole="tab"
        accessibilityState={{ selected: isFocused }}
        accessibilityLabel={label}
        testID={
          typeof options.tabBarButtonTestID === 'string'
            ? options.tabBarButtonTestID
            : undefined
        }
        onPress={onPress}
        onLongPress={onLongPress}
        activeOpacity={0.7}
        style={styles.tabItem}
      >
        <Icon
          name={
            route.name as 'today' | 'work-orders' | 'notifications' | 'profile'
          }
          color={iconColor}
          size={21}
        />
        <Text
          style={[
            styles.tabLabel,
            { color: textColor },
            isFocused && styles.tabLabelActive,
          ]}
          numberOfLines={1}
        >
          {label}
        </Text>
        {isFocused && <View style={styles.activeIndicator} />}
      </TouchableOpacity>
    );
  };

  return (
    <>
      {/* Quick Actions Modal Sheet */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}
        statusBarTranslucent
      >
        <View style={StyleSheet.absoluteFill}>
          {/* Backdrop */}
          <Pressable
            style={StyleSheet.absoluteFill}
            onPress={() => setMenuOpen(false)}
            accessibilityLabel="Dismiss quick actions"
            accessibilityRole="button"
          >
            <View style={styles.modalBackdrop} />
          </Pressable>

          {/* Action Menu Card as independent sibling */}
          <View
            style={[
              styles.actionMenuCard,
              {
                width: dockWidth,
                left: horizontalMargin,
                bottom: bottomOffset + 76,
              },
            ]}
            accessibilityRole="menu"
            accessibilityLabel="Quick Actions Menu"
          >
            {/* Menu Header */}
            <View style={styles.menuHeader}>
              <Text style={styles.menuTitle}>QUICK ACTIONS</Text>
              <TouchableOpacity
                onPress={() => setMenuOpen(false)}
                accessibilityRole="button"
                accessibilityLabel="Close quick actions"
                style={styles.closeButton}
                activeOpacity={0.7}
              >
                <Icon name="close" color="#94A3B8" size={16} />
              </TouchableOpacity>
            </View>

            <View style={styles.menuDivider} />

            {/* Action Items */}
            {QUICK_ACTIONS.map((item) => (
              <TouchableOpacity
                key={item.id}
                onPress={() => handleSelectAction(item)}
                accessibilityRole="button"
                accessibilityLabel={`${item.title}, ${item.subtitle}`}
                activeOpacity={0.75}
                style={styles.actionRow}
              >
                <View style={styles.actionIconBadge}>
                  <Icon name={item.icon} color={colors.accent} size={18} />
                </View>
                <View style={styles.actionTextContainer}>
                  <Text style={styles.actionItemTitle}>{item.title}</Text>
                  <Text style={styles.actionItemSubtitle}>{item.subtitle}</Text>
                </View>
              </TouchableOpacity>
            ))}
          </View>
        </View>
      </Modal>

      {/* Floating Navigation Bar Dock */}
      <View
        style={[
          styles.dockWrapper,
          {
            left: horizontalMargin,
            right: horizontalMargin,
            bottom: bottomOffset,
          },
        ]}
        pointerEvents="box-none"
      >
        <View style={styles.dockContainer}>
          {/* Left Tabs (Today, Jobs) */}
          {leftRoutes.map((route: NavRoute) => {
            const originalIndex = routes.findIndex(
              (r: NavRoute) => r.key === route.key,
            );
            return renderTab(route, originalIndex);
          })}

          {/* Prominent Central Action Button (Orbix-inspired) */}
          <View style={styles.centerActionWrapper}>
            <TouchableOpacity
              accessibilityRole="button"
              accessibilityLabel={
                menuOpen ? 'Close quick actions' : 'Open quick actions'
              }
              onPress={handleCenterAction}
              activeOpacity={0.82}
              style={[
                styles.centerActionButton,
                menuOpen && styles.centerActionButtonActive,
              ]}
            >
              <View style={menuOpen ? styles.centerIconRotated : undefined}>
                <Icon
                  name="plus"
                  color={menuOpen ? colors.accent : colors.deepNavy}
                  size={20}
                />
              </View>
            </TouchableOpacity>
          </View>

          {/* Right Tabs (Alerts, Profile) */}
          {rightRoutes.map((route: NavRoute) => {
            const originalIndex = routes.findIndex(
              (r: NavRoute) => r.key === route.key,
            );
            return renderTab(route, originalIndex);
          })}
        </View>
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    alignItems: 'center',
    zIndex: 100,
  },
  dockContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    width: '100%',
    height: 64,
    borderRadius: 32,
    backgroundColor: colors.deepNavy,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: 8,
    // Layered elevation & shadow
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.3,
    shadowRadius: 14,
    elevation: 12,
  },
  tabItem: {
    flex: 1,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 4,
    position: 'relative',
  },
  tabLabel: {
    fontSize: 10.5,
    fontWeight: '500',
    letterSpacing: 0.2,
    marginTop: 2,
  },
  tabLabelActive: {
    fontWeight: '700',
  },
  activeIndicator: {
    position: 'absolute',
    bottom: 4,
    width: 14,
    height: 2.5,
    borderRadius: 1.5,
    backgroundColor: colors.accent,
  },
  centerActionWrapper: {
    width: 52,
    height: '100%',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerActionButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: '#FFFFFF',
    borderWidth: 2.5,
    borderColor: colors.accent,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 3 },
    shadowOpacity: 0.22,
    shadowRadius: 4,
    elevation: 5,
  },
  centerActionButtonActive: {
    backgroundColor: '#0F172A',
    borderColor: colors.accent,
  },
  centerIconRotated: {
    transform: [{ rotate: '45deg' }],
  },
  modalBackdrop: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(15, 23, 42, 0.45)',
  },
  actionMenuCard: {
    position: 'absolute',
    backgroundColor: colors.deepNavy,
    borderRadius: 24,
    borderWidth: 1.5,
    borderColor: 'rgba(255, 255, 255, 0.16)',
    paddingVertical: 14,
    paddingHorizontal: 16,
    shadowColor: '#000000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.38,
    shadowRadius: 16,
    elevation: 16,
  },
  menuHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingBottom: 8,
    paddingHorizontal: 4,
  },
  menuTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.8,
    color: '#94A3B8',
  },
  closeButton: {
    width: 28,
    height: 28,
    borderRadius: 14,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
  },
  menuDivider: {
    height: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.1)',
    marginBottom: 8,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 14,
    minHeight: 48,
  },
  actionIconBadge: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: 'rgba(201, 75, 22, 0.14)',
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: 12,
  },
  actionTextContainer: {
    flex: 1,
  },
  actionItemTitle: {
    fontSize: 13,
    fontWeight: '600',
    color: '#FFFFFF',
    marginBottom: 1,
  },
  actionItemSubtitle: {
    fontSize: 11,
    fontWeight: '400',
    color: '#94A3B8',
  },
});
