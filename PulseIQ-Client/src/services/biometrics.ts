import ReactNativeBiometrics from 'react-native-biometrics';

/**
 * Thin wrapper around react-native-biometrics so screens never touch the
 * native module directly (and tests can mock this module alone).
 * v3 exports a class — one shared instance is enough.
 */
const biometrics = new ReactNativeBiometrics();

/** Real sensor availability (Face ID / fingerprint), false on simulators or devices without a sensor. */
export const isBiometricAvailable = async (): Promise<boolean> => {
  try {
    const { available } = await biometrics.isSensorAvailable();
    return Boolean(available);
  } catch {
    return false;
  }
};

/** Shows the OS biometric prompt; resolves true only when the user authenticates. */
export const promptBiometric = async (promptMessage: string): Promise<boolean> => {
  try {
    // TEMP DEBUG
    console.log('[biometrics] simplePrompt start', promptMessage);
    const result = await biometrics.simplePrompt({ promptMessage });
    console.log('[biometrics] simplePrompt result', JSON.stringify(result));
    return Boolean(result?.success);
  } catch (e) {
    // TEMP DEBUG
    console.log('[biometrics] simplePrompt error', String(e));
    return false;
  }
};
