import EncryptedStorage from 'react-native-encrypted-storage';

export async function secureSaveItem(key: string, value: unknown) {
  try {
    await EncryptedStorage.setItem(key, JSON.stringify(value));
  } catch {
    // ignore secure storage failure to keep app usable in development
  }
}

export async function secureLoadItem<T>(key: string): Promise<T | null> {
  try {
    const stored = await EncryptedStorage.getItem(key);
    return stored ? (JSON.parse(stored) as T) : null;
  } catch {
    return null;
  }
}

export async function secureRemoveItem(key: string) {
  try {
    await EncryptedStorage.removeItem(key);
  } catch {
    // ignore secure storage failure
  }
}
