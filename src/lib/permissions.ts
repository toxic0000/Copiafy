import { Alert, Linking } from 'react-native';
import * as ImagePicker from 'expo-image-picker';

async function ensurePermission(
  check: () => Promise<ImagePicker.PermissionResponse>,
  request: () => Promise<ImagePicker.PermissionResponse>,
  deniedMessage: string,
): Promise<boolean> {
  const current = await check();
  if (current.granted) return true;

  if (current.canAskAgain) {
    const requested = await request();
    if (requested.granted) return true;
  }

  Alert.alert('Permission needed', deniedMessage, [
    { text: 'Cancel', style: 'cancel' },
    { text: 'Open Settings', onPress: () => Linking.openSettings() },
  ]);
  return false;
}

export function ensureCameraPermission() {
  return ensurePermission(
    ImagePicker.getCameraPermissionsAsync,
    ImagePicker.requestCameraPermissionsAsync,
    'Camera access is needed to take photos. Enable it in Settings to continue.',
  );
}

export function ensureMediaLibraryPermission() {
  return ensurePermission(
    ImagePicker.getMediaLibraryPermissionsAsync,
    ImagePicker.requestMediaLibraryPermissionsAsync,
    'Photo library access is needed to upload photos. Enable it in Settings to continue.',
  );
}
