import React from 'react';
import { useColorScheme } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { EventsStackParamList } from '@navigation/types';
import { EventsScreen } from '@features/events/screens/EventsScreen';
import { EventDetailScreen } from '@features/events/screens/EventDetailScreen';
import { springScreenOptions } from '@navigation/animations';

const Stack = createNativeStackNavigator<EventsStackParamList>();

export const EventsStack = () => {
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
      <Stack.Screen name="Events" component={EventsScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="EventDetail"
        component={EventDetailScreen}
        options={{ title: 'Event Details' }}
      />
    </Stack.Navigator>
  );
};
