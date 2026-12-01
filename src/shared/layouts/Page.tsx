import type { ReactNode } from 'react';
import { ConnectionBanner } from '../hooks/DemoConnection';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  View,
} from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { router } from 'expo-router';
import { ScreenShell } from './ScreenShell';
import { Text } from '../ui/Text';
import { colors, spacing } from '../theme/tokens';

export function Page({
  title,
  subtitle,
  back = false,
  footer,
  tabScreen = false,
  backgroundColor,
  header,
  children,
}: {
  title: string;
  subtitle?: string;
  back?: boolean;
  footer?: ReactNode;
  tabScreen?: boolean;
  backgroundColor?: string;
  header?: ReactNode;
  children: ReactNode;
}) {
  return (
    <ScreenShell
      tabScreen={tabScreen}
      {...(backgroundColor ? { backgroundColor } : {})}
    >
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          style={{ flex: 1 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          contentContainerStyle={[
            styles.scrollContent,
            tabScreen && { paddingBottom: 104 },
          ]}
        >
          {/* Back navigation */}
          {back && (
            <Pressable
              accessibilityRole="button"
              accessibilityLabel="Go back"
              onPress={() =>
                router.canGoBack() ? router.back() : router.replace('/today')
              }
              style={({ pressed }) => [
                styles.backRow,
                pressed && { opacity: 0.6 },
              ]}
            >
              <Svg width={16} height={16} viewBox="0 0 24 24" fill="none">
                <Path
                  d="m15 5-7 7 7 7"
                  stroke={colors.inkSecondary}
                  strokeWidth={1.8}
                  strokeLinecap="round"
                />
              </Svg>
              <Text variant="metadata" style={{ color: colors.inkSecondary }}>
                Back
              </Text>
            </Pressable>
          )}

          {header}

          {/* Page title block */}
          <View style={styles.titleBlock}>
            <Text variant="title" accessibilityRole="header">
              {title}
            </Text>
            {subtitle && (
              <Text variant="metadata" style={{ color: colors.inkSecondary }}>
                {subtitle}
              </Text>
            )}
          </View>

          <ConnectionBanner />

          {children}
        </ScrollView>

        {footer && <View style={styles.footer}>{footer}</View>}
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}

const styles = StyleSheet.create({
  scrollContent: {
    flexGrow: 1,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  backRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    alignSelf: 'flex-start',
    paddingVertical: spacing.xs,
    marginBottom: spacing.xs,
  },
  titleBlock: {
    gap: spacing.xs,
    marginBottom: spacing.xs,
  },
  footer: {
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.xs,
    gap: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
});
