import { useState } from 'react';
import { View, PanResponder, Alert, StyleSheet } from 'react-native';
import Svg, { Path, Line } from 'react-native-svg';
import { Text } from '@/shared/ui/Text';
import { Field } from '@/shared/ui/Field';
import { Button } from '@/shared/ui/Button';
import { colors, radii, spacing } from '@/shared/theme/tokens';
import { useDiscardGuard } from '@/shared/hooks/useDiscardGuard';

export function SignaturePad({
  initialSignerName = '',
  initialSignerRole = '',
  onSave,
  onCancel,
}: {
  initialSignerName?: string;
  initialSignerRole?: string;
  onSave: (
    paths: readonly string[],
    signerName: string,
    signerRoleOrTitle: string,
    signatureVectorSvg: string,
  ) => Promise<void>;
  onCancel: () => void;
}) {
  const [signerName, setSignerName] = useState(initialSignerName);
  const [signerRole, setSignerRole] = useState(initialSignerRole);
  const [paths, setPaths] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const isDirty =
    paths.length > 0 ||
    signerName !== initialSignerName ||
    signerRole !== initialSignerRole;
  useDiscardGuard(isDirty);

  const responder = PanResponder.create({
    onStartShouldSetPanResponder: () => !busy,
    onMoveShouldSetPanResponder: () => !busy,
    onPanResponderGrant: (e) => {
      const { locationX: x, locationY: y } = e.nativeEvent;
      setPaths((p) => [...p, `M${Math.round(x)},${Math.round(y)} l0.1,0.1`]);
    },
    onPanResponderMove: (e) => {
      const { locationX: x, locationY: y } = e.nativeEvent;
      setPaths((p) =>
        p.map((path, i) =>
          i === p.length - 1
            ? `${path} L${Math.round(x)},${Math.round(y)}`
            : path,
        ),
      );
    },
  });

  const handleConfirmSave = async () => {
    if (!signerName.trim()) {
      setError('Please provide the signer full name.');
      return;
    }
    if (!signerRole.trim()) {
      setError('Please provide the signer role or title.');
      return;
    }
    if (paths.length === 0) {
      setError('Please obtain the customer signature drawing.');
      return;
    }

    setError('');
    setBusy(true);

    const svgString = `<svg viewBox="0 0 400 180" xmlns="http://www.w3.org/2000/svg">${paths.map((d) => `<path d="${d}" stroke="#0F172A" stroke-width="2" fill="none" />`).join('')}</svg>`;

    try {
      await onSave(paths, signerName.trim(), signerRole.trim(), svgString);
    } catch (e: any) {
      setError(e.message || String(e));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text variant="body" style={{ color: colors.ink }}>
        Enter customer details and obtain digital signature on device.
      </Text>

      {error ? (
        <View style={styles.errorContainer}>
          <Text
            variant="metadata"
            style={styles.errorText}
            accessibilityRole="alert"
          >
            {error}
          </Text>
        </View>
      ) : null}

      <Field
        label="Customer Signer Full Name"
        value={signerName}
        onChangeText={setSignerName}
      />

      <Field
        label="Signer Role or Title (e.g. Facility Manager)"
        value={signerRole}
        onChangeText={setSignerRole}
      />

      <View style={styles.padWrapper}>
        <Text variant="label" style={styles.padLabel}>
          SIGNATURE DRAWING (USE FINGER)
        </Text>
        <View
          {...responder.panHandlers}
          accessible
          accessibilityLabel="Signature drawing area. Use a finger to sign on the baseline."
          style={styles.canvas}
        >
          <Svg pointerEvents="none" width="100%" height="100%">
            {/* Subtle baseline guide */}
            <Line
              x1="20"
              y1="140"
              x2="380"
              y2="140"
              stroke="#CBD5E1"
              strokeWidth="1"
              strokeDasharray="4,4"
            />
            {paths.map((d, i) => (
              <Path
                key={i}
                d={d}
                stroke={colors.ink}
                strokeWidth={2.2}
                fill="none"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            ))}
          </Svg>
          {paths.length === 0 && (
            <View style={styles.canvasPlaceholder} pointerEvents="none">
              <Text variant="metadata" style={{ color: colors.inkMuted }}>
                Sign on the baseline above ✍️
              </Text>
            </View>
          )}
        </View>
      </View>

      <View style={styles.buttonGroup}>
        <Button
          label="Confirm & Submit Customer Sign-Off"
          disabled={!paths.length || !signerName.trim() || !signerRole.trim()}
          busy={busy}
          onPress={() => void handleConfirmSave()}
        />

        <Button
          label="Clear Signature Drawing"
          disabled={busy || paths.length === 0}
          variant="secondary"
          onPress={() => setPaths([])}
        />

        <Button
          label="Cancel"
          disabled={busy}
          variant="secondary"
          onPress={() => {
            if (!isDirty) {
              onCancel();
              return;
            }
            Alert.alert(
              'Discard signature draft?',
              'Entered signer information and drawing will not be saved.',
              [
                { text: 'Keep Editing', style: 'cancel' },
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
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: spacing.md,
    backgroundColor: colors.surface,
  },
  errorContainer: {
    backgroundColor: '#FEF2F2',
    borderWidth: 1,
    borderColor: '#FECACA',
    borderRadius: radii.control,
    padding: spacing.sm,
  },
  errorText: {
    color: '#B91C1C',
    fontWeight: '600',
  },
  padWrapper: {
    gap: spacing.xs,
  },
  padLabel: {
    color: colors.inkMuted,
    letterSpacing: 0.5,
  },
  canvas: {
    height: 180,
    backgroundColor: '#FFFFFF',
    borderRadius: radii.container,
    borderWidth: 1.5,
    borderColor: colors.controlBorder,
    overflow: 'hidden',
    position: 'relative',
  },
  canvasPlaceholder: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
  },
  buttonGroup: {
    gap: spacing.sm,
    marginTop: spacing.xs,
  },
});
