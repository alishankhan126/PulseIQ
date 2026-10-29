import AsyncStorage from '@react-native-async-storage/async-storage';

export const loadCachedData = async <T>(key: string): Promise<T | null> => {
  try {
    const stored = await AsyncStorage.getItem(key);
    if (!stored) {
      return null;
    }

    return JSON.parse(stored) as T;
  } catch {
    return null;
  }
};

export const saveCachedData = async <T>(key: string, data: T): Promise<void> => {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(data));
  } catch {
    // noop
  }
};
