import { useColorScheme, Appearance } from 'react-native';

export const useTheme = () => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  const setColorScheme = (value: 'light' | 'dark') => {
    Appearance.setColorScheme(value);
  };

  const toggleColorScheme = () => {
    setColorScheme(isDark ? 'light' : 'dark');
  };

  return { isDark, colorScheme: scheme ?? 'light', setColorScheme, toggleColorScheme };
};
