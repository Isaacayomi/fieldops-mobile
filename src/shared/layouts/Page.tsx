import type { ReactNode } from 'react';
import { ConnectionBanner } from '../hooks/DemoConnection';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { router } from 'expo-router';
import { ScreenShell } from './ScreenShell';
import { Text } from '../ui/Text';
import { Button } from '../ui/Button';
import { spacing } from '../theme/tokens';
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
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          contentInsetAdjustmentBehavior="never"
          automaticallyAdjustContentInsets={false}
          contentContainerStyle={{
            flexGrow: 1,
            paddingBottom: spacing.xl,
            gap: spacing.md,
          }}
        >
          {back && (
            <View style={{ alignSelf: 'flex-start' }}>
              <Button
                label="‹ Back"
                variant="secondary"
                onPress={() =>
                  router.canGoBack() ? router.back() : router.replace('/today')
                }
              />
            </View>
          )}
          {header}
          <Text variant="title" accessibilityRole="header">
            {title}
          </Text>
          {subtitle && <Text variant="metadata">{subtitle}</Text>}
          <ConnectionBanner />
          {children}
        </ScrollView>
        {footer && (
          <View style={{ paddingVertical: spacing.md, gap: spacing.sm }}>
            {footer}
          </View>
        )}
      </KeyboardAvoidingView>
    </ScreenShell>
  );
}
