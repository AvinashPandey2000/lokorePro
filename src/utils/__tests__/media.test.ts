import * as ImagePicker from 'expo-image-picker';

import { captureMedia, sanitizeFileName, selectMedia, validatePickedMedia } from '../media';

describe('media', () => {
  it('sanitises file names before upload', () => {
    expect(sanitizeFileName('../../etc/passwd')).toBe('_etc_passwd');
    expect(sanitizeFileName('ordonnance médicale.pdf')).toBe('ordonnance_m_dicale.pdf');
    expect(sanitizeFileName('')).toBe('upload');
  });

  it('rejects files that are too large or of the wrong type', () => {
    const base = { uri: 'file://x', fileName: 'x', width: 1, height: 1 };
    expect(validatePickedMedia({ ...base, mimeType: 'image/png', size: 1024 })).toBeNull();
    expect(validatePickedMedia({ ...base, mimeType: 'text/html', size: 1024 })).not.toBeNull();
    expect(validatePickedMedia({ ...base, mimeType: 'image/png', size: 50 * 1024 * 1024 })).not.toBeNull();
  });

  it('treats cancellation as an outcome, not an error', async () => {
    expect(await selectMedia()).toEqual({ status: 'cancelled' });
  });

  it('reports a denied permission and whether it can be asked again', async () => {
    jest.mocked(ImagePicker.requestCameraPermissionsAsync).mockResolvedValueOnce({
      granted: false,
      canAskAgain: false,
      status: ImagePicker.PermissionStatus?.DENIED,
      expires: 'never',
    } as ImagePicker.PermissionResponse);
    expect(await captureMedia()).toEqual({ status: 'permissionDenied', canAskAgain: false });
  });

  it('returns picked assets that pass validation', async () => {
    jest.mocked(ImagePicker.launchImageLibraryAsync).mockResolvedValueOnce({
      canceled: false,
      assets: [{ uri: 'file://a.jpg', fileName: 'a.jpg', mimeType: 'image/jpeg', fileSize: 2048, width: 10, height: 10 }],
    } as ImagePicker.ImagePickerResult);
    expect(await selectMedia()).toMatchObject({ status: 'picked', assets: [{ fileName: 'a.jpg', size: 2048 }] });
  });
});
