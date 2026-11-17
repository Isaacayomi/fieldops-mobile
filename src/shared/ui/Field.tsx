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
      <Text nativeID={id} variant="label" style={styles.fieldLabel}>
        {label.toUpperCase()}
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
        placeholderTextColor={colors.inkMuted}
      />
      {hint && (
        <Text variant="metadata" style={{ color: colors.inkSecondary }}>
          {hint}
        </Text>
      )}
      {error && (
        <Text
          accessibilityRole="alert"
          style={{ color: colors.danger, fontSize: 13 }}
        >
          {error}
        </Text>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { gap: spacing.xs + 2 },
  fieldLabel: {
    color: colors.inkSecondary,
    letterSpacing: 0.6,
  },
  input: {
    minHeight: 48,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm + 2,
    fontSize: 15,
    color: colors.ink,
    backgroundColor: colors.surface,
    borderColor: colors.controlBorder,
    borderWidth: 1,
    borderRadius: radii.control,
  },
});
