import { Platform } from 'react-native';
import { requireOptionalNativeModule } from 'expo';

/**
 * expo-video, or null when this install doesn't have it. The video player was added in v2.0.62, but over-the-air
 * updates also reach apps installed from v2.0.0 on, where loading it closed the app at launch. Those show stills.
 */
export const video: typeof import('expo-video') | null =
  Platform.OS === 'web' || requireOptionalNativeModule('ExpoVideo') ? (require('expo-video') as typeof import('expo-video')) : null;
