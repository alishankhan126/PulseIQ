import { useColorScheme } from 'react-native';
import { useGlobalStore } from '@store/useGlobalStore';

/**
 * The app's effective color scheme: the user's persisted Settings override
 * (light/dark) when set, otherwise the system scheme.
 */
export const useAppColorScheme = () => {
  const systemScheme = useColorScheme();
  const themeOverride = useGlobalStore(state => state.themeOverride);
  return themeOverride ?? systemScheme ?? 'light';
};

export const useIsDark = () => {
  return useAppColorScheme() === 'dark';
};
