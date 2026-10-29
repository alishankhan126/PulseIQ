import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Button } from '@components/Button';

type EmptyStateProps = {
  icon: string;
  title: string;
  subtitle: string;
  actionLabel?: string;
  onAction?: () => void;
};

export const EmptyState = ({ icon, title, subtitle, actionLabel, onAction }: EmptyStateProps) => (
  <View className="items-center py-16 px-8 gap-4">
    <View className="w-20 h-20 rounded-3xl bg-primary-50 dark:bg-indigo-950 items-center justify-center">
      <Ionicons name={icon} size={36} color="#6366F1" />
    </View>
    <Text className="text-base font-bold text-zinc-900 dark:text-zinc-50 text-center">{title}</Text>
    <Text className="text-sm text-zinc-500 dark:text-zinc-400 text-center leading-relaxed">{subtitle}</Text>
    {actionLabel && onAction && (
      <Button title={actionLabel} variant="primary" size="sm" onPress={onAction} className="mt-2" />
    )}
  </View>
);
