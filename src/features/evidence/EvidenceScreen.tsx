import { useState } from 'react';
import { Image, Pressable, View, Modal, StyleSheet } from 'react-native';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { Section, StatePanel } from '@/shared/ui/Operational';
import { useJob, useDraft } from '../work-orders/hooks';
import { localCommands } from '@/services';
import { CameraCapture } from './CameraCapture';
import { colors, radii, spacing } from '@/shared/theme/tokens';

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

  const currentPhotos = draft.evidence.filter((e) => e.context === context);

  return (
    <Page title={data.workOrder.reference} subtitle="Evidence capture" back>
      {capture ? (
        <View style={styles.captureContainer}>
          <View style={styles.captureHeader}>
            <Text variant="recordTitle" style={{ color: colors.ink }}>
              Capture {context} photo
            </Text>
            <View style={styles.contextBadge}>
              <Text variant="label" style={styles.contextBadgeText}>
                {context.toUpperCase()}
              </Text>
            </View>
          </View>
          <CameraCapture
            onCancel={() => setCapture(false)}
            onSave={async (uri) => {
              await localCommands.addEvidence(scope, id, { uri, context });
              setCapture(false);
            }}
          />
        </View>
      ) : (
        <>
          {/* Segmented Context Selector */}
          <View style={styles.segmentedRow}>
            {(['Before', 'After'] as const).map((value) => {
              const isSelected = context === value;
              const count = draft.evidence.filter(
                (e) => e.context === value,
              ).length;
              return (
                <Pressable
                  key={value}
                  accessibilityRole="button"
                  accessibilityLabel={`${value} photos, ${count} captured`}
                  accessibilityState={{ selected: isSelected }}
                  onPress={() => setContext(value)}
                  style={[
                    styles.segmentTab,
                    isSelected && styles.segmentTabActive,
                  ]}
                >
                  <Text
                    variant="control"
                    style={[
                      styles.segmentTabText,
                      isSelected && styles.segmentTabTextActive,
                    ]}
                  >
                    {value} ({count})
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <Section title={`${context.toUpperCase()} PHOTOS (${currentPhotos.length})`}>
            <View style={styles.evidenceBody}>
              {currentPhotos.length > 0 ? (
                <View style={styles.photoGrid}>
                  {currentPhotos.map((e, index) => (
                    <Pressable
                      key={e.id}
                      accessibilityRole="button"
                      accessibilityLabel={`Review ${e.context.toLowerCase()} photo ${index + 1}`}
                      onPress={() => setPreview(e.uri)}
                      style={styles.photoWrapper}
                    >
                      <Image
                        source={{ uri: e.uri }}
                        style={styles.photoThumbnail}
                        accessibilityLabel={`${e.context} evidence ${index + 1}`}
                      />
                      <View style={styles.tapToEnlarge}>
                        <Text variant="label" style={styles.tapText}>
                          Tap to view
                        </Text>
                      </View>
                    </Pressable>
                  ))}
                </View>
              ) : (
                <View style={styles.emptyNotice}>
                  <Text variant="metadata" style={{ color: colors.inkSecondary }}>
                    No {context.toLowerCase()} photos captured yet for this job.
                  </Text>
                </View>
              )}

              <Button
                label={`Take ${context.toLowerCase()} photo`}
                onPress={() => setCapture(true)}
              />
            </View>
          </Section>
        </>
      )}

      {/* Fullscreen Photo Preview Modal */}
      <Modal visible={Boolean(preview)} onRequestClose={() => setPreview('')}>
        <Page title="Photo preview" back>
          <View style={styles.modalContent}>
            <Image
              source={{ uri: preview }}
              style={styles.fullPreview}
              resizeMode="contain"
              accessibilityLabel="Evidence photo preview"
            />
            <Button label="Close preview" onPress={() => setPreview('')} />
          </View>
        </Page>
      </Modal>
    </Page>
  );
}

const styles = StyleSheet.create({
  segmentedRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  segmentTab: {
    flex: 1,
    minHeight: 44,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: colors.ink,
    borderColor: colors.ink,
  },
  segmentTabText: {
    color: colors.inkSecondary,
  },
  segmentTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  captureContainer: {
    gap: spacing.md,
  },
  captureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  contextBadge: {
    backgroundColor: colors.accentSubtle,
    borderWidth: 1,
    borderColor: colors.accentBorder,
    borderRadius: radii.label,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  contextBadgeText: {
    color: colors.accent,
    fontWeight: '600',
  },
  evidenceBody: {
    padding: spacing.lg,
    gap: spacing.lg,
  },
  photoGrid: {
    gap: spacing.md,
  },
  photoWrapper: {
    borderRadius: radii.container,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surfaceRaised,
  },
  photoThumbnail: {
    height: 220,
    width: '100%',
  },
  tapToEnlarge: {
    paddingVertical: spacing.xs + 2,
    backgroundColor: colors.surface,
    alignItems: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  tapText: {
    color: colors.inkSecondary,
  },
  emptyNotice: {
    paddingVertical: spacing.md,
  },
  modalContent: {
    gap: spacing.lg,
  },
  fullPreview: {
    height: 420,
    width: '100%',
    borderRadius: radii.container,
    backgroundColor: colors.surfaceRaised,
  },
});
