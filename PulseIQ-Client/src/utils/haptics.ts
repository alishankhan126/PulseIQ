import { Platform, Vibration } from 'react-native';

const LIGHT_TAP_MS = 10;

export function lightHaptic() {
  if (Platform.OS === 'android') {
    Vibration.vibrate(LIGHT_TAP_MS);
  }
}
