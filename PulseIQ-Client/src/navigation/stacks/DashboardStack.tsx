import React from 'react';
import { useColorScheme } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { DashboardStackParamList } from '@navigation/types';
import { DashboardScreen } from '@features/dashboard/screens/DashboardScreen';
import { EventDetailScreen } from '@features/events/screens/EventDetailScreen';
import { MarketIndexDetailScreen } from '@features/market/screens/MarketIndexDetailScreen';
import { springScreenOptions } from '@navigation/animations';

const Stack = createNativeStackNavigator<DashboardStackParamList>();

export const DashboardStack = () => {
  const isDark = useColorScheme() === 'dark';

  return (
    <Stack.Navigator
      screenOptions={{
        ...springScreenOptions,
        headerStyle: { backgroundColor: isDark ? '#18181B' : '#FFFFFF' },
        headerTintColor: isDark ? '#FAFAFA' : '#09090B',
        headerShadowVisible: false,
        headerBackTitle: '',
      }}>
      <Stack.Screen name="Dashboard" component={DashboardScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="EventDetail"
        component={EventDetailScreen}
        options={{ title: 'Event Details' }}
      />
      <Stack.Screen
        name="MarketDetail"
        component={MarketIndexDetailScreen}
        options={{ title: 'Index Details' }}
      />
    </Stack.Navigator>
  );
};
