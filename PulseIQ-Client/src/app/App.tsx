import '../../global.css';

import React from 'react';
import { StatusBar, useColorScheme } from 'react-native';
import { NavigationContainer } from '@react-navigation/native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { RootNavigator } from '@navigation/RootNavigator';
import { linking } from '@navigation/linking';
import { initSentry } from '@services/sentry';
import { HydrationProvider } from './HydrationProvider';

export default function App() {
  const isDark = useColorScheme() === 'dark';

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
        <NavigationContainer linking={linking}>
          <RootNavigator />
        </NavigationContainer>
      </HydrationProvider>
    </SafeAreaProvider>
  );
}
