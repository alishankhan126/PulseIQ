import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { PressableScale } from '@components/PressableScale';

type SectionHeaderProps = {
  icon: string;
  title: string;
  actionLabel?: string;
  onActionPress?: () => void;
};

export const SectionHeader = ({ icon, title, actionLabel, onActionPress }: SectionHeaderProps) => (
  <View className="flex-row justify-between items-center">
    <View className="flex-row items-center gap-2">
      <View className="w-7 h-7 rounded-full bg-primary-50 dark:bg-indigo-950 items-center justify-center">
        <Ionicons name={icon} size={14} color="#6366F1" />
      </View>
      <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
        {title}
      </Text>
    </View>
    {actionLabel && onActionPress && (
      <PressableScale onPress={onActionPress}>
        <View className="flex-row items-center gap-0.5">
          <Text className="text-xs font-semibold text-primary-600">{actionLabel}</Text>
          <Ionicons name="chevron-forward" size={12} color="#6366F1" />
        </View>
      </PressableScale>
    )}
  </View>
);
