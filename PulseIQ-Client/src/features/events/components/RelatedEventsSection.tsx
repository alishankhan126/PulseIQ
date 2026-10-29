import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { FinancialEvent } from '@/types/index';
import { EVENT_TYPE_ICON } from '@features/events/constants';
import { formatDate } from '@utils/formatters';

type RelatedEventsSectionProps = {
  events: FinancialEvent[];
  onEventPress: (eventId: string) => void;
};

export const RelatedEventsSection = ({ events, onEventPress }: RelatedEventsSectionProps) => {
  if (events.length === 0) return null;

  return (
    <View className="gap-3">
      <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-500 uppercase px-0">
        Related Events
      </Text>
      <FlashList
        horizontal
        data={events}
        keyExtractor={item => item.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={{ gap: 10 }}
        renderItem={({ item: event }) => (
          <PressableScale
            onPress={() => onEventPress(event.id)}
            className="bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 p-3"
            style={{ width: 200 }}>
            <View className="flex-row items-center gap-2 mb-2">
              <View className="w-8 h-8 rounded-lg bg-primary-50 dark:bg-indigo-950 items-center justify-center">
                <Ionicons
                  name={EVENT_TYPE_ICON[event.type] ?? 'calendar-outline'}
                  size={16}
                  color="#6366F1"
                />
              </View>
              <View className="flex-1">
                <Text className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                  {event.company.ticker}
                </Text>
                <Text className="text-xs text-zinc-500 capitalize">{event.type}</Text>
              </View>
            </View>
            <Text
              className="text-xs font-medium text-zinc-700 dark:text-zinc-300"
              numberOfLines={2}>
              {event.title}
            </Text>
            <Text className="text-xs text-zinc-500 dark:text-zinc-500 mt-1">
              {formatDate(event.date, { month: 'short', day: 'numeric', year: 'numeric' })}
            </Text>
          </PressableScale>
        )}
      />
    </View>
  );
};
