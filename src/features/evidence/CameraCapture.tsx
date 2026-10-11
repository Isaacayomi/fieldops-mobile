import { radii } from '@/shared/theme/tokens';
import { useRef, useState } from 'react';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { Image, Linking, View } from 'react-native';
import { useIsFocused } from 'expo-router';
import { Button } from '@/shared/ui/Button';
import { Text } from '@/shared/ui/Text';
import { StatePanel } from '@/shared/ui/Operational';
import { useDiscardGuard } from '@/shared/hooks/useDiscardGuard';
export function CameraCapture({
  onSave,
  onCancel,
}: {
  onSave: (uri: string) => Promise<void>;
  onCancel: () => void;
}) {
  const [permission, requestPermission] = useCameraPermissions();
  const camera = useRef<CameraView>(null);
  const focused = useIsFocused();
  const [uri, setUri] = useState('');
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  useDiscardGuard(Boolean(uri));
  const capture = async () => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const photo = await camera.current?.takePictureAsync();
      if (!photo) throw new Error('Camera did not return a photo.');
      setUri(photo.uri);
    } catch (e) {
      setError(String(e));
    } finally {
      setBusy(false);
    }
  };
  if (!permission)
    return <StatePanel title="Checking camera permission…" busy />;
  if (!permission.granted)
    return (
      <View style={{ gap: 12 }}>
        <Text>Camera access is needed to capture job evidence.</Text>
        <Button
          label={permission.canAskAgain ? 'Allow camera' : 'Open settings'}
          onPress={() => {
            void (
              permission.canAskAgain
                ? requestPermission()
                : Linking.openSettings()
            ).catch((e) => setError(String(e)));
          }}
        />
        <Button label="Cancel capture" variant="secondary" onPress={onCancel} />
        {error && <Text accessibilityRole="alert">{error}</Text>}
      </View>
    );
  return (
    <View style={{ gap: 12 }}>
      {uri ? (
        <Image
          source={{ uri }}
          accessibilityLabel="Captured photo preview"
          style={{ width: '100%', height: 320, borderRadius: radii.container }}
          resizeMode="contain"
        />
      ) : focused ? (
        <CameraView
          ref={camera}
          style={{
            height: 320,
            borderRadius: radii.container,
            overflow: 'hidden',
          }}
          facing="back"
          onCameraReady={() => setReady(true)}
          onMountError={(e) => setError(e.message)}
        />
      ) : null}
      {error && <Text accessibilityRole="alert">{error}</Text>}
      {uri ? (
        <>
          <Button
            label="Retain session photo"
            busy={busy}
            onPress={() => {
              setBusy(true);
              void onSave(uri)
                .then(() => setUri(''))
                .catch((e) => setError(String(e)))
                .finally(() => setBusy(false));
            }}
          />
          <Button
            label="Retake"
            disabled={busy}
            variant="secondary"
            onPress={() => {
              setUri('');
              setReady(false);
            }}
          />
        </>
      ) : (
        <Button
          label="Take photo"
          disabled={!ready}
          busy={busy}
          onPress={() => void capture()}
        />
      )}
      <Button
        label={uri ? 'Discard capture' : 'Cancel capture'}
        variant="secondary"
        disabled={busy}
        onPress={() => {
          if (uri) {
            setUri('');
            setReady(false);
          } else onCancel();
        }}
      />
    </View>
  );
}
