import { ScrollView, StyleSheet, View } from 'react-native';
import { ScreenShell } from '@/shared/layouts/ScreenShell';
import { Brand } from '@/shared/brand/Brand';
import { StatePanel } from '@/shared/ui/Operational';
import { spacing } from '@/shared/theme/tokens';

export function SessionLoadingScreen({
  error,
  retry,
}: {
  error: string;
  retry: () => void;
}) {
  return (
    <ScreenShell manageAppearance={false}>
      <ScrollView
        style={{ flex: 1 }}
        contentContainerStyle={styles.content}
        contentInsetAdjustmentBehavior="never"
        automaticallyAdjustContentInsets={false}
      >
        <Brand />
        {error && (
          <View style={styles.error}>
            <StatePanel
              title="Session unavailable"
              message={error}
              onRetry={retry}
            />
          </View>
        )}
      </ScrollView>
    </ScreenShell>
  );
}
const styles = StyleSheet.create({
  content: {
    flexGrow: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingVertical: spacing.xl,
  },
  error: { alignSelf: 'stretch', marginTop: spacing.xl },
});
