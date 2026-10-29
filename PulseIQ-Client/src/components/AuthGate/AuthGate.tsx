import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Button } from '@components/Button';

type AuthGateProps = {
  children: React.ReactNode;
  isAuthenticated: boolean;
  onSignInPress: () => void;
  title?: string;
  subtitle?: string;
};

export const AuthGate = ({
  children,
  isAuthenticated,
  onSignInPress,
  title = 'Sign in required',
  subtitle = 'Sign in to access this feature.',
}: AuthGateProps) => {
  if (isAuthenticated) {
    return <>{children}</>;
  }

  return (
    <View className="flex-1 items-center justify-center bg-zinc-50 dark:bg-zinc-950 px-8 gap-4">
      <View className="w-16 h-16 rounded-2xl bg-primary-50 dark:bg-indigo-950 items-center justify-center">
        <Ionicons name="lock-closed-outline" size={28} color="#6366F1" />
      </View>
      <Text className="text-lg font-bold text-zinc-900 dark:text-zinc-50 text-center">{title}</Text>
      <Text className="text-sm text-zinc-500 dark:text-zinc-400 text-center leading-relaxed">{subtitle}</Text>
      <Button title="Sign In" fullWidth size="lg" onPress={onSignInPress} className="mt-2" />
    </View>
  );
};
