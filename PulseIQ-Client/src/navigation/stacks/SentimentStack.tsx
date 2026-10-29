import React from 'react';
import { useColorScheme } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { SentimentStackParamList } from '@navigation/types';
import { SentimentScreen } from '@features/sentiment/screens/SentimentScreen';
import { SentimentDetailScreen } from '@features/sentiment/screens/SentimentDetailScreen';
import { springScreenOptions } from '@navigation/animations';

const Stack = createNativeStackNavigator<SentimentStackParamList>();

export const SentimentStack = () => {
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
      <Stack.Screen name="Sentiment" component={SentimentScreen} options={{ headerShown: false }} />
      <Stack.Screen
        name="SentimentDetail"
        component={SentimentDetailScreen}
        options={({ route }) => ({
          title: route.params?.ticker ? `${route.params.ticker} Analysis` : 'Sentiment Analysis',
        })}
      />
    </Stack.Navigator>
  );
};
