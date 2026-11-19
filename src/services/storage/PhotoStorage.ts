/**
 * Copies a captured photo from temporary camera cache into persistent app document storage
 * so the image file survives OS cache purges and app restarts.
 */
export async function persistCapturedPhoto(
  temporaryUri: string,
  workOrderId: string,
  context: 'Before' | 'After',
): Promise<string> {
  try {
    const FileSystem = (await import('expo-file-system/legacy')) as any;
    const docDir = FileSystem.documentDirectory;
    if (!docDir || !temporaryUri.startsWith('file://')) {
      return temporaryUri;
    }

    const photosDir = `${docDir}fieldops-photos/`;
    const dirInfo = await FileSystem.getInfoAsync(photosDir);
    if (!dirInfo.exists) {
      await FileSystem.makeDirectoryAsync(photosDir, { intermediates: true });
    }

    const filename = `${workOrderId}-${context.toLowerCase()}-${Date.now()}.jpg`;
    const destinationUri = `${photosDir}${filename}`;

    await FileSystem.copyAsync({
      from: temporaryUri,
      to: destinationUri,
    });

    return destinationUri;
  } catch {
    // In mock/test environments or if copying fails, retain original URI
    return temporaryUri;
  }
}
