import { View, StyleSheet, Pressable } from 'react-native';
import { Field } from '@/shared/ui/Field';
import { Text } from '@/shared/ui/Text';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import type { ChecklistItem, ChecklistResponse } from './model';

export function ChecklistInput({
  item,
  response,
  raw,
  onChange,
  error,
}: {
  item: ChecklistItem;
  response: ChecklistResponse | undefined;
  raw: string;
  onChange: (response: ChecklistResponse, raw?: string) => void;
  error: string | null;
}) {
  const isYesNo = item.type === 'yesNo';
  const isText = item.type === 'text';

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text variant="recordTitle" style={styles.itemTitle}>
          {item.label}
        </Text>
        {item.required && (
          <View style={styles.requiredBadge}>
            <Text variant="label" style={styles.requiredText}>
              REQUIRED
            </Text>
          </View>
        )}
      </View>

      {item.instructions ? (
        <Text variant="metadata" style={styles.instructions}>
          {item.instructions}
        </Text>
      ) : null}

      {isYesNo ? (
        <View style={styles.segmentedGroup}>
          {[true, false].map((value) => {
            const isSelected =
              response?.type === 'yesNo' && response.value === value;
            return (
              <Pressable
                key={String(value)}
                accessibilityRole="button"
                accessibilityLabel={`${item.label}, ${value ? 'Yes' : 'No'}`}
                accessibilityState={{ selected: isSelected }}
                onPress={() =>
                  onChange({ itemId: item.id, type: 'yesNo', value })
                }
                style={({ pressed }) => [
                  styles.segmentButton,
                  isSelected && styles.segmentButtonSelected,
                  pressed && { opacity: 0.8 },
                ]}
              >
                <Text
                  variant="control"
                  style={[
                    styles.segmentText,
                    isSelected && styles.segmentTextSelected,
                  ]}
                >
                  {value ? 'Yes' : 'No'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      ) : isText ? (
        <Field
          label="Response"
          multiline
          maxLength={item.maxLength}
          value={response?.type === 'text' ? response.value : ''}
          onChangeText={(value) =>
            onChange({ itemId: item.id, type: 'text', value })
          }
        />
      ) : (
        <View style={{ gap: spacing.xs }}>
          <Field
            label={`Value${item.unit ? ` (${item.unit})` : ''}`}
            keyboardType="numeric"
            value={raw}
            onChangeText={(value) =>
              onChange(
                {
                  itemId: item.id,
                  type: 'numeric',
                  value: value.trim() === '' ? null : Number(value),
                },
                value,
              )
            }
          />
          {item.min !== undefined || item.max !== undefined ? (
            <Text variant="metadata" style={{ color: colors.inkMuted }}>
              Expected range:{' '}
              {[
                item.min !== undefined ? `min ${item.min}` : null,
                item.max !== undefined ? `max ${item.max}` : null,
              ]
                .filter(Boolean)
                .join(', ')}
              {item.unit ? ` ${item.unit}` : ''}
            </Text>
          ) : null}
        </View>
      )}

      {error ? (
        <Text
          accessibilityRole="alert"
          variant="metadata"
          style={{ color: colors.danger, marginTop: 4 }}
        >
          {error}
        </Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    padding: spacing.lg,
    gap: spacing.sm + 2,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  itemTitle: {
    flex: 1,
    color: colors.ink,
  },
  requiredBadge: {
    backgroundColor: colors.accentSubtle,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radii.label,
    paddingHorizontal: spacing.xs + 2,
    paddingVertical: 2,
  },
  requiredText: {
    color: colors.accent,
    fontSize: 10,
    fontWeight: '600',
  },
  instructions: {
    color: colors.inkSecondary,
    marginTop: -2,
  },
  segmentedGroup: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
  segmentButton: {
    flex: 1,
    minHeight: 48,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.controlBorder,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentButtonSelected: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  segmentText: {
    color: colors.ink,
  },
  segmentTextSelected: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
});
