import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

type DashboardSearchBarProps = {
  onPress: () => void;
};

export const DashboardSearchBar = ({ onPress }: DashboardSearchBarProps) => (
  <PressableScale
    onPress={onPress}
    
    className="flex-row items-center bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-700 px-3 h-11 gap-2">
    <Ionicons name="search-outline" size={16} color="#A1A1AA" />
    <Text className="flex-1 text-sm text-zinc-500 dark:text-zinc-400">
      Search events, tickers, companies...
    </Text>
    <Ionicons name="chevron-forward" size={16} color="#D4D4D8" />
  </PressableScale>
);
