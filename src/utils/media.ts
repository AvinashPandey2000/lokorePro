import * as ImagePicker from 'expo-image-picker';

import { validateFileSize, validateFileType } from './validators';
import type { ValidationError } from './validators';

// Camera and library picking through expo-image-picker. Permissions are
// requested here, at the moment the user asked for the feature (least
// privilege), and the result is a discriminated union so callers handle every
// outcome — including cancellation, which is not an error.

export const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/heic', 'application/pdf'] as const;
export const MAX_UPLOAD_MB = 5;

export interface PickedMedia {
  uri: string;
  fileName: string;
  mimeType: string;
  size: number;
  width: number;
  height: number;
}

export type MediaPickResult =
  | { status: 'picked'; assets: PickedMedia[] }
  | { status: 'cancelled' }
  | { status: 'permissionDenied'; canAskAgain: boolean }
  | { status: 'invalid'; error: ValidationError }
  | { status: 'error' };

/** Keeps only safe filename characters before a file is uploaded. */
export const sanitizeFileName = (name: string): string => {
  // Path separators and dot runs become `_`, so `../../x` cannot climb directories.
  const cleaned = name
    .replace(/[^A-Za-z0-9._-]/g, '_')
    .replace(/\.{2,}/g, '_')
    .replace(/_{2,}/g, '_');
  return cleaned.replace(/^\.+/, '').slice(0, 100) || 'upload';
};

const toPicked = (asset: ImagePicker.ImagePickerAsset): PickedMedia => ({
  uri: asset.uri,
  fileName: sanitizeFileName(asset.fileName ?? 'upload.jpg'),
  mimeType: asset.mimeType ?? 'image/jpeg',
  size: asset.fileSize ?? 0,
  width: asset.width,
  height: asset.height,
});

export const validatePickedMedia = (asset: PickedMedia): ValidationError | null =>
  validateFileType({ type: asset.mimeType }, ALLOWED_UPLOAD_TYPES) ??
  validateFileSize({ size: asset.size }, MAX_UPLOAD_MB);

const finish = (result: ImagePicker.ImagePickerResult): MediaPickResult => {
  if (result.canceled) {
    return { status: 'cancelled' };
  }
  const assets = result.assets.map(toPicked);
  for (const asset of assets) {
    const error = validatePickedMedia(asset);
    if (error) {
      return { status: 'invalid', error };
    }
  }
  return { status: 'picked', assets };
};

const PICKER_OPTIONS: ImagePicker.ImagePickerOptions = {
  mediaTypes: ['images'],
  quality: 0.8,
  exif: false,
};

export const captureMedia = async (): Promise<MediaPickResult> => {
  try {
    const permission = await ImagePicker.requestCameraPermissionsAsync();
    if (!permission.granted) {
      return { status: 'permissionDenied', canAskAgain: permission.canAskAgain };
    }
    return finish(await ImagePicker.launchCameraAsync(PICKER_OPTIONS));
  } catch {
    return { status: 'error' };
  }
};

export const selectMedia = async (options: { multiple?: boolean } = {}): Promise<MediaPickResult> => {
  try {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      return { status: 'permissionDenied', canAskAgain: permission.canAskAgain };
    }
    return finish(
      await ImagePicker.launchImageLibraryAsync({
        ...PICKER_OPTIONS,
        allowsMultipleSelection: options.multiple ?? false,
      }),
    );
  } catch {
    return { status: 'error' };
  }
};
