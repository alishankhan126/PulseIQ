import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { FinancialEvent } from '@/types/index';
import { EVENT_TYPE_ICON, SENTIMENT_BADGE } from '@features/events/constants';

type EventHeroCardProps = {
  event: FinancialEvent;
};

export const EventHeroCard = ({ event }: EventHeroCardProps) => {
  const sentInfo = event.sentiment ? SENTIMENT_BADGE[event.sentiment] : null;

  return (
    <Card className="items-center py-6 gap-2">
      <View className="w-14 h-14 rounded-2xl bg-primary-50 dark:bg-indigo-950 items-center justify-center mb-1">
        <Ionicons
          name={EVENT_TYPE_ICON[event.type] ?? 'calendar-outline'}
          size={28}
          color="#6366F1"
        />
      </View>
      <View className="flex-row items-center gap-2">
        <Text className="text-base font-bold text-zinc-900 dark:text-zinc-50">
          {event.company.ticker}
        </Text>
        <View className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
          <Text className="text-xs text-zinc-500 dark:text-zinc-400">{event.company.exchange}</Text>
        </View>
      </View>
      <Text className="text-sm text-zinc-500 dark:text-zinc-400">{event.company.name}</Text>
      <View className="flex-row gap-2 mt-1 flex-wrap justify-center">
        <View className="px-2.5 py-1 rounded-full bg-primary-50 dark:bg-indigo-950">
          <Text className="text-xs font-semibold text-primary-600 capitalize">{event.type}</Text>
        </View>
        {sentInfo && (
          <View className="px-2.5 py-1 rounded-full" style={{ backgroundColor: sentInfo.bg }}>
            <Text className="text-xs font-semibold" style={{ color: sentInfo.text }}>
              {sentInfo.label}
            </Text>
          </View>
        )}
      </View>
    </Card>
  );
};
