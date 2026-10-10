import { useContext, useId } from 'react';
import { TextInput, View, StyleSheet, type TextInputProps } from 'react-native';
import { FontReadyContext } from '@/shared/theme/FontContext';
import { colors, radii, spacing, typography } from '@/shared/theme/tokens';
import { Text } from './Text';
type Props = TextInputProps & { label: string; error?: string; hint?: string };
export function Field({ label, error, hint, style, ...props }: Props) {
  const id = useId();
  const fontsReady = useContext(FontReadyContext);
  return (
    <View style={styles.container}>
      <Text nativeID={id} variant="metadata">
        {label}
      </Text>
      <TextInput
        {...props}
        accessibilityLabel={label}
        accessibilityLabelledBy={id}
        style={[
          styles.input,
          fontsReady && { fontFamily: typography.body.fontFamily },
          error && { borderColor: colors.danger },
          style,
        ]}
      />
      {hint && <Text variant="metadata">{hint}</Text>}
      {error && (
        <Text accessibilityRole="alert" style={{ color: colors.danger }}>
          {error}
        </Text>
      )}
    </View>
  );
}
const styles = StyleSheet.create({
  container: { gap: spacing.sm },
  input: {
    minHeight: 48,
    padding: spacing.md,
    fontSize: 16,
    color: colors.ink,
    backgroundColor: colors.surface,
    borderColor: colors.controlBorder,
    borderWidth: 1,
    borderRadius: radii.control,
  },
});
