import { useState } from 'react';
import { View, PanResponder, Alert } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { colors, radii } from '@/shared/theme/tokens';
import { useDiscardGuard } from '@/shared/hooks/useDiscardGuard';
export function SignaturePad({
  onSave,
  onCancel,
}: {
  onSave: (paths: readonly string[]) => Promise<void>;
  onCancel: () => void;
}) {
  const [paths, setPaths] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useDiscardGuard(paths.length > 0);
  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => !busy,
    onMoveShouldSetPanResponder: () => !busy,
    onPanResponderGrant: (e) => {
      const { locationX: x, locationY: y } = e.nativeEvent;
      setPaths((p) => [...p, `M${x},${y} l0.1,0.1`]);
    },
    onPanResponderMove: (e) => {
      const { locationX: x, locationY: y } = e.nativeEvent;
      setPaths((p) =>
        p.map((path, i) => (i === p.length - 1 ? `${path} L${x},${y}` : path)),
      );
    },
  });
  return (
    <View style={{ gap: 12 }}>
      <Text>
        Draw a signature below. This demonstration does not confirm customer
        service.
      </Text>
      <View
        {...responder.panHandlers}
        accessible
        accessibilityLabel="Signature drawing area. Use a finger to draw. Alternative acknowledgement policy is not yet configured."
        style={{
          height: 180,
          backgroundColor: colors.surface,
          borderRadius: radii.container,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: colors.controlBorder,
        }}
      >
        <Svg pointerEvents="none" width="100%" height="100%">
          {paths.map((d, i) => (
            <Path
              key={i}
              d={d}
              stroke={colors.ink}
              strokeWidth={2}
              fill="none"
            />
          ))}
        </Svg>
      </View>
      {error && <Text accessibilityRole="alert">{error}</Text>}
      <Button
        label="Retain session signature"
        disabled={!paths.length}
        busy={busy}
        onPress={() => {
          setBusy(true);
          void onSave(paths)
            .then(() => setPaths([]))
            .catch((e) => setError(String(e)))
            .finally(() => setBusy(false));
        }}
      />
      <Button
        label="Clear drawing"
        disabled={busy}
        variant="secondary"
        onPress={() => setPaths([])}
      />
      <Button
        label="Cancel signature"
        disabled={busy}
        variant="secondary"
        onPress={() => {
          if (!paths.length) {
            onCancel();
            return;
          }
          Alert.alert(
            'Discard signature?',
            'The drawing has not been retained.',
            [
              { text: 'Stay', style: 'cancel' },
              {
                text: 'Discard',
                style: 'destructive',
                onPress: () => {
                  setPaths([]);
                  onCancel();
                },
              },
            ],
          );
        }}
      />
    </View>
  );
}
