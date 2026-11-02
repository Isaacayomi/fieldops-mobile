import { radii } from '@/shared/theme/tokens';
import { useState } from 'react';
import { Image, Pressable, View, Modal } from 'react-native';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { Notice, Section, StatePanel } from '@/shared/ui/Operational';
import { useJob, useDraft } from '../work-orders/hooks';
import { localCommands } from '@/services';
import { CameraCapture } from './CameraCapture';
export function EvidenceScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
  const [context, setContext] = useState<'Before' | 'After'>('Before');
  const [capture, setCapture] = useState(false);
  const [preview, setPreview] = useState('');
  if (!data)
    return (
      <Page title="Evidence" back>
        <StatePanel
          title={loading ? 'Loading evidence…' : 'Job unavailable'}
          message={error}
          busy={loading}
          onRetry={retry}
        />
      </Page>
    );
  return (
    <Page title={data.workOrder.reference} subtitle="Evidence" back>
      {capture ? (
        <>
          <Text variant="section">{context} photo</Text>
          <CameraCapture
            onCancel={() => setCapture(false)}
            onSave={async (uri) => {
              await localCommands.addEvidence(scope, id, { uri, context });
              setCapture(false);
            }}
          />
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', gap: 8 }}>
            {(['Before', 'After'] as const).map((value) => (
              <Button
                key={value}
                label={value}
                variant={context === value ? 'primary' : 'secondary'}
                onPress={() => setContext(value)}
              />
            ))}
          </View>
          <Section title={`${context} photos`}>
            {draft.evidence
              .filter((e) => e.context === context)
              .map((e) => (
                <Pressable
                  key={e.id}
                  accessibilityRole="button"
                  accessibilityLabel={`Review ${e.context.toLowerCase()} photo`}
                  onPress={() => setPreview(e.uri)}
                >
                  <Image
                    source={{ uri: e.uri }}
                    style={{
                      height: 200,
                      width: '100%',
                      borderRadius: radii.container,
                    }}
                    accessibilityLabel={`${e.context} evidence`}
                  />
                </Pressable>
              ))}
            {!draft.evidence.some((e) => e.context === context) && (
              <Text>No {context.toLowerCase()} photos captured.</Text>
            )}
            <Button
              label={`Add ${context.toLowerCase()} photo`}
              onPress={() => setCapture(true)}
            />
          </Section>
        </>
      )}
      <Modal visible={Boolean(preview)} onRequestClose={() => setPreview('')}>
        <Page title="Photo preview">
          <Image
            source={{ uri: preview }}
            style={{
              height: 400,
              width: '100%',
              borderRadius: radii.container,
            }}
            resizeMode="contain"
            accessibilityLabel="Evidence photo preview"
          />
          <Button label="Close preview" onPress={() => setPreview('')} />
        </Page>
      </Modal>
    </Page>
  );
}
