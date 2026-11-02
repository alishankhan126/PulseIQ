import '../../global.css';

import React from 'react';
import { StatusBar } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from '@navigation/RootNavigator';
import { linking } from '@navigation/linking';
import { initSentry } from '@services/sentry';
import { useAppColorScheme } from '@hooks/useAppColorScheme';
import { HydrationProvider } from './HydrationProvider';
import { UnlockGate } from './UnlockGate';

export default function App() {
  const colorScheme = useAppColorScheme();
  const isDark = colorScheme === 'dark';

  React.useEffect(() => {
    initSentry();
  }, []);

  return (
    <SafeAreaProvider>
      <StatusBar
        barStyle={isDark ? 'light-content' : 'dark-content'}
        backgroundColor="transparent"
        translucent
      />
      <HydrationProvider>
        <UnlockGate>
          <NavigationContainer linking={linking}>
            <RootNavigator />
          </NavigationContainer>
        </UnlockGate>
      </HydrationProvider>
    </SafeAreaProvider>
  );
}
