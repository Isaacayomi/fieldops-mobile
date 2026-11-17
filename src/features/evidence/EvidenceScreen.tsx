import { useState } from 'react';
import { Image, Pressable, View, Modal, StyleSheet } from 'react-native';
import * as DocumentPicker from 'expo-document-picker';
import { Page } from '@/shared/layouts/Page';
import { Text } from '@/shared/ui/Text';
import { Button } from '@/shared/ui/Button';
import { Section, StatePanel } from '@/shared/ui/Operational';
import { useJob, useDraft } from '../work-orders/hooks';
import { localCommands, technicianService } from '@/services';
import { persistCapturedPhoto } from '@/services/storage/PhotoStorage';
import { CameraCapture } from './CameraCapture';
import { colors, radii, spacing } from '@/shared/theme/tokens';

const MAX_PDF_BYTES = 10 * 1024 * 1024; // 10MB limit

interface StagedDocument {
  name: string;
  size: number;
  mimeType: string;
  uri: string;
  base64: string;
  context: 'Before' | 'After';
}

/**
 * Reads raw binary file bytes as base64 string across native (Expo FileSystem) and Web environments.
 */
async function readAssetBytes(
  asset: DocumentPicker.DocumentPickerAsset,
): Promise<{ base64: string; size: number }> {
  // 1. If File object is provided (Web API)
  if (asset.file) {
    const webFile: File = asset.file;
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const dataUrl = reader.result as string;
        const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
        resolve({ base64: base64 || '', size: webFile.size });
      };
      reader.onerror = reject;
      reader.readAsDataURL(webFile);
    });
  }

  // 2. React Native / Expo native environment with FileSystem
  try {
    const FileSystem = (await import('expo-file-system/legacy')) as any;
    if (FileSystem && typeof FileSystem.readAsStringAsync === 'function') {
      const base64 = await FileSystem.readAsStringAsync(asset.uri, {
        encoding: 'base64',
      });
      const size = asset.size ?? Math.round((base64.length * 3) / 4);
      return { base64, size };
    }
  } catch {
    // Continue to fetch fallback
  }

  // 3. Fallback for content:// or blob: URIs
  const response = await fetch(asset.uri);
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = reader.result as string;
      const base64 = dataUrl.includes(',') ? dataUrl.split(',')[1] : dataUrl;
      resolve({ base64: base64 || '', size: blob.size || asset.size || 0 });
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

export function EvidenceScreen({ id }: { id: string }) {
  const { data, loading, error, retry } = useJob(id);
  const { draft, scope } = useDraft(id);
  const [context, setContext] = useState<'Before' | 'After'>('Before');
  const [capture, setCapture] = useState(false);
  const [preview, setPreview] = useState<{
    uri: string;
    name?: string;
    size?: number;
    isDoc: boolean;
  } | null>(null);

  // Staged document awaiting user confirmation before upload
  const [stagedDoc, setStagedDoc] = useState<StagedDocument | null>(null);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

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

  const handlePickDocument = async () => {
    setPickerError(null);
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        // User dismissed the document picker
        return;
      }

      const asset = result.assets[0]!;
      const isPdf =
        asset.mimeType?.toLowerCase() === 'application/pdf' ||
        asset.name.toLowerCase().endsWith('.pdf');

      if (!isPdf) {
        setPickerError(
          'Selected file is not a PDF document. Please select a valid PDF file.',
        );
        return;
      }

      if (asset.size && asset.size > MAX_PDF_BYTES) {
        setPickerError(
          `Selected file exceeds 10MB limit (${(asset.size / (1024 * 1024)).toFixed(1)}MB).`,
        );
        return;
      }

      const { base64, size } = await readAssetBytes(asset);
      if (size > MAX_PDF_BYTES) {
        setPickerError(
          `Selected file exceeds 10MB limit (${(size / (1024 * 1024)).toFixed(1)}MB).`,
        );
        return;
      }

      setStagedDoc({
        name: asset.name,
        size,
        mimeType: 'application/pdf',
        uri: asset.uri,
        base64,
        context,
      });
    } catch (err: any) {
      setPickerError(
        `Failed to select document: ${err.message || 'Unknown error'}`,
      );
    }
  };

  const handleSubmitStagedDocument = async () => {
    if (!stagedDoc) return;
    setIsSubmitting(true);
    setPickerError(null);

    const docDataUri = `data:application/pdf;base64,${stagedDoc.base64}`;

    try {
      await localCommands.addEvidence(scope, id, {
        uri: docDataUri,
        context: stagedDoc.context,
        type: 'document',
        mimeType: 'application/pdf',
        fileName: stagedDoc.name,
        fileSizeBytes: stagedDoc.size,
      });

      try {
        await technicianService.addEvidence(
          scope,
          id,
          stagedDoc.context,
          docDataUri,
          stagedDoc.name,
          {
            type: 'document',
            mimeType: 'application/pdf',
            fileName: stagedDoc.name,
            fileSizeBytes: stagedDoc.size,
            fileData: stagedDoc.base64,
          },
        );
      } catch {
        // Retained in persistent local draft if offline
      }

      setStagedDoc(null);
    } catch (err: any) {
      setPickerError(
        `Failed to submit document: ${err.message || 'Unknown error'}`,
      );
    } finally {
      setIsSubmitting(false);
    }
  };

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
            onSave={async (temporaryUri) => {
              const uri = await persistCapturedPhoto(temporaryUri, id, context);
              await localCommands.addEvidence(scope, id, { uri, context });
              try {
                await technicianService.addEvidence(
                  scope,
                  id,
                  context,
                  uri,
                  `${context} evidence photo`,
                );
              } catch {
                // Kept in persistent draft if offline
              }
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
                  onPress={() => {
                    setContext(value);
                    setStagedDoc(null);
                    setPickerError(null);
                  }}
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

          <Section
            title={`${context.toUpperCase()} EVIDENCE (${currentPhotos.length})`}
          >
            <View style={styles.evidenceBody}>
              {currentPhotos.length > 0 ? (
                <View style={styles.photoGrid}>
                  {currentPhotos.map((e, index) => {
                    const isDoc =
                      e.uri.toLowerCase().endsWith('.pdf') ||
                      (e as any).type === 'document' ||
                      Boolean((e as any).fileName?.endsWith('.pdf'));
                    const docName =
                      (e as any).fileName ||
                      e.uri.split('/').pop() ||
                      'Document.pdf';
                    const docSize = (e as any).fileSizeBytes;

                    return (
                      <Pressable
                        key={e.id}
                        accessibilityRole="button"
                        accessibilityLabel={`Review ${e.context.toLowerCase()} evidence ${index + 1}`}
                        onPress={() =>
                          setPreview({
                            uri: e.uri,
                            name: docName,
                            size: docSize,
                            isDoc,
                          })
                        }
                        style={styles.photoWrapper}
                      >
                        {isDoc ? (
                          <View
                            style={[
                              styles.photoThumbnail,
                              {
                                backgroundColor: '#fef2f2',
                                alignItems: 'center',
                                justifyContent: 'center',
                                padding: spacing.xs,
                              },
                            ]}
                          >
                            <Text
                              variant="recordTitle"
                              style={{ color: '#b91c1c', fontWeight: '700' }}
                            >
                              PDF
                            </Text>
                            <Text
                              variant="label"
                              style={{
                                color: '#7f1d1d',
                                fontSize: 9,
                                marginTop: 4,
                                textAlign: 'center',
                              }}
                              numberOfLines={1}
                            >
                              {docName}
                            </Text>
                          </View>
                        ) : (
                          <Image
                            source={{ uri: e.uri }}
                            style={styles.photoThumbnail}
                            accessibilityLabel={`${e.context} evidence ${index + 1}`}
                          />
                        )}
                        <View style={styles.tapToEnlarge}>
                          <Text variant="label" style={styles.tapText}>
                            {isDoc ? 'View Doc' : 'Tap to view'}
                          </Text>
                        </View>
                      </Pressable>
                    );
                  })}
                </View>
              ) : (
                <View style={styles.emptyNotice}>
                  <Text
                    variant="metadata"
                    style={{ color: colors.inkSecondary }}
                  >
                    No {context.toLowerCase()} evidence captured yet for this
                    job.
                  </Text>
                </View>
              )}

              {/* Picker Error Alert */}
              {pickerError && (
                <View style={styles.pickerErrorBox}>
                  <Text
                    variant="metadata"
                    style={{ color: '#b91c1c', flex: 1 }}
                  >
                    {pickerError}
                  </Text>
                  <Pressable
                    onPress={() => setPickerError(null)}
                    accessibilityRole="button"
                    accessibilityLabel="Dismiss error"
                  >
                    <Text
                      variant="metadata"
                      style={{ color: '#b91c1c', fontWeight: 'bold' }}
                    >
                      ✕
                    </Text>
                  </Pressable>
                </View>
              )}

              {/* Staged Document Card: allows review, cancellation or submission */}
              {stagedDoc && (
                <View style={styles.stagedCard}>
                  <View style={styles.stagedHeader}>
                    <View style={styles.pdfBadge}>
                      <Text variant="recordTitle" style={styles.pdfBadgeText}>
                        PDF
                      </Text>
                    </View>
                    <View style={{ flex: 1 }}>
                      <Text
                        variant="recordTitle"
                        numberOfLines={1}
                        style={{ color: colors.ink }}
                      >
                        {stagedDoc.name}
                      </Text>
                      <Text
                        variant="metadata"
                        style={{ color: colors.inkSecondary }}
                      >
                        {(stagedDoc.size / 1024).toFixed(1)} KB • Ready to
                        submit ({stagedDoc.context})
                      </Text>
                    </View>
                  </View>
                  <View
                    style={{
                      flexDirection: 'row',
                      gap: spacing.sm,
                      marginTop: spacing.xs,
                    }}
                  >
                    <View style={{ flex: 1 }}>
                      <Button
                        label={isSubmitting ? 'Submitting…' : 'Submit Document'}
                        disabled={isSubmitting}
                        onPress={handleSubmitStagedDocument}
                      />
                    </View>
                    <View style={{ flex: 1 }}>
                      <Button
                        label="Remove / Cancel"
                        variant="secondary"
                        disabled={isSubmitting}
                        onPress={() => setStagedDoc(null)}
                      />
                    </View>
                  </View>
                </View>
              )}

              <View style={{ gap: spacing.sm, marginTop: spacing.xs }}>
                <Button
                  label={`Take ${context.toLowerCase()} photo`}
                  onPress={() => setCapture(true)}
                />
                <Button
                  label={`Attach ${context.toLowerCase()} document (PDF)`}
                  variant="secondary"
                  onPress={handlePickDocument}
                />
              </View>
            </View>
          </Section>
        </>
      )}

      {/* Fullscreen Photo / Document Preview Modal */}
      <Modal visible={Boolean(preview)} onRequestClose={() => setPreview(null)}>
        <Page
          title={preview?.isDoc ? 'Document preview' : 'Photo preview'}
          back
        >
          <View style={styles.modalContent}>
            {preview?.isDoc ? (
              <View
                style={{
                  padding: spacing.xl,
                  alignItems: 'center',
                  justifyContent: 'center',
                  backgroundColor: '#fef2f2',
                  borderRadius: radii.container,
                  borderWidth: 1,
                  borderColor: '#fca5a5',
                  gap: spacing.md,
                }}
              >
                <Text
                  variant="recordTitle"
                  style={{ color: '#b91c1c', fontSize: 28, fontWeight: '700' }}
                >
                  PDF DOCUMENT
                </Text>
                <Text
                  variant="recordTitle"
                  style={{ color: colors.ink, textAlign: 'center' }}
                >
                  {preview.name || preview.uri.split('/').pop()}
                </Text>
                {preview.size && (
                  <Text
                    variant="metadata"
                    style={{ color: colors.inkSecondary }}
                  >
                    File Size: {(preview.size / 1024).toFixed(1)} KB
                  </Text>
                )}
                <Text
                  variant="metadata"
                  style={{ color: colors.inkSecondary, textAlign: 'center' }}
                >
                  Verified PDF Document Attachment (MIME: application/pdf)
                </Text>
              </View>
            ) : (
              preview?.uri && (
                <Image
                  source={{ uri: preview.uri }}
                  style={styles.fullPreview}
                  resizeMode="contain"
                  accessibilityLabel="Evidence photo preview"
                />
              )
            )}
            <Button label="Close preview" onPress={() => setPreview(null)} />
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
    minHeight: 48,
    borderRadius: radii.control,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentTabActive: {
    backgroundColor: colors.accent,
    borderColor: colors.accent,
  },
  segmentTabText: {
    color: colors.ink,
  },
  segmentTabTextActive: {
    color: '#FFFFFF',
    fontWeight: '600',
  },
  evidenceBody: {
    gap: spacing.md,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  photoWrapper: {
    width: '48%',
    borderRadius: radii.control,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: colors.border,
    position: 'relative',
  },
  photoThumbnail: {
    width: '100%',
    aspectRatio: 4 / 3,
  },
  tapToEnlarge: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    paddingVertical: spacing.xs,
    alignItems: 'center',
  },
  tapText: {
    color: '#fff',
    fontSize: 10,
    fontWeight: '600',
  },
  emptyNotice: {
    padding: spacing.lg,
    backgroundColor: colors.surfaceRaised,
    borderRadius: radii.container,
    alignItems: 'center',
  },
  stagedCard: {
    backgroundColor: '#eff6ff',
    borderRadius: radii.container,
    borderWidth: 1,
    borderColor: '#bfdbfe',
    padding: spacing.md,
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  stagedHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  pdfBadge: {
    width: 44,
    height: 44,
    borderRadius: radii.control,
    backgroundColor: '#fee2e2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pdfBadgeText: {
    color: '#b91c1c',
    fontWeight: '700',
    fontSize: 12,
  },
  pickerErrorBox: {
    backgroundColor: '#fef2f2',
    borderWidth: 1,
    borderColor: '#fca5a5',
    borderRadius: radii.control,
    padding: spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  captureContainer: {
    gap: spacing.md,
  },
  captureHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  contextBadge: {
    backgroundColor: colors.surfaceRaised,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radii.control,
  },
  contextBadgeText: {
    color: colors.inkSecondary,
    fontWeight: '600',
  },
  modalContent: {
    flex: 1,
    padding: spacing.md,
    gap: spacing.md,
  },
  fullPreview: {
    flex: 1,
    width: '100%',
    backgroundColor: '#000',
    borderRadius: radii.container,
  },
});
