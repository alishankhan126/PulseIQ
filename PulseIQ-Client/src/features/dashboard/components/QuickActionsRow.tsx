import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import Ionicons from 'react-native-vector-icons/Ionicons';

export type QuickActionKey = 'all' | 'earnings' | 'ipo' | 'sentiment';

type QuickAction = {
  key: QuickActionKey;
  label: string;
  icon: string;
};

const ACTIONS: QuickAction[] = [
  { key: 'all', label: 'All Events', icon: 'list-outline' },
  { key: 'earnings', label: 'Earnings', icon: 'bar-chart-outline' },
  { key: 'ipo', label: 'IPO', icon: 'flag-outline' },
  { key: 'sentiment', label: 'Sentiment', icon: 'pulse-outline' },
];

const ICON_SIZE = 14;
const ICON_BOX = 16;

type QuickActionsRowProps = {
  onAction: (key: QuickActionKey) => void;
};

export const QuickActionsRow = ({ onAction }: QuickActionsRowProps) => (
  <FlashList
    horizontal
    data={ACTIONS}
    keyExtractor={item => item.key}
    showsHorizontalScrollIndicator={false}
    contentContainerStyle={{ gap: 8, paddingVertical: 2 }}
    renderItem={({ item: action }) => (
      <PressableScale onPress={() => onAction(action.key)}>
        <View className="flex-row items-center gap-2 px-3.5 py-2.5 min-h-[36px] rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200/80 dark:border-zinc-700">
          <View
            className="items-center justify-center"
            style={{ width: ICON_BOX, height: ICON_BOX }}>
            <Ionicons name={action.icon} size={ICON_SIZE} color="#6366F1" />
          </View>
          <Text className="text-xs font-semibold text-zinc-700 dark:text-zinc-300 leading-none">
            {action.label}
          </Text>
        </View>
      </PressableScale>
    )}
  />
);
