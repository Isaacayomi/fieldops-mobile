import { View, StyleSheet } from 'react-native';
import { Brand } from '@/shared/brand/Brand';
import { spacing } from '@/shared/theme/tokens';

export function AuthHeader() {
  return (
    <View style={styles.header}>
      <Brand />
    </View>
  );
}
const styles = StyleSheet.create({
  header: {
    alignItems: 'center',
    paddingTop: spacing.xl,
    paddingBottom: spacing.xl,
  },
});
