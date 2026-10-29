import { useColorScheme } from 'react-native';
import { useGlobalStore } from '@store/useGlobalStore';

export const useAppColorScheme = () => {
  const systemScheme = useColorScheme();
  const themeOverride = useGlobalStore(state => (state as any).themeOverride);
  return themeOverride ?? systemScheme ?? 'light';
};

export const useIsDark = () => {
  return useAppColorScheme() === 'dark';
};
