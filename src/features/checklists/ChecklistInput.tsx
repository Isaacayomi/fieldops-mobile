import { View } from 'react-native';
import { Field } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';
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
  return (
    <View style={{ gap: 8 }}>
      <Text variant="recordTitle">
        {item.label}
        {item.required ? ' · Required' : ''}
      </Text>
      {item.instructions && <Text variant="metadata">{item.instructions}</Text>}
      {item.type === 'yesNo' ? (
        <View style={{ flexDirection: 'row', gap: 8 }}>
          {[true, false].map((value) => (
            <Button
              key={String(value)}
              label={value ? 'Yes' : 'No'}
              selected={response?.type === 'yesNo' && response.value === value}
              variant={
                response?.type === 'yesNo' && response.value === value
                  ? 'primary'
                  : 'secondary'
              }
              onPress={() =>
                onChange({ itemId: item.id, type: 'yesNo', value })
              }
            />
          ))}
        </View>
      ) : item.type === 'text' ? (
        <Field
          label={item.label}
          multiline
          value={response?.type === 'text' ? response.value : ''}
          onChangeText={(value) =>
            onChange({ itemId: item.id, type: 'text', value })
          }
        />
      ) : (
        <Field
          label={`${item.label}${item.unit ? ` (${item.unit})` : ''}`}
          keyboardType="numbers-and-punctuation"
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
      )}
      {error && <Text accessibilityRole="alert">{error}</Text>}
    </View>
  );
}
