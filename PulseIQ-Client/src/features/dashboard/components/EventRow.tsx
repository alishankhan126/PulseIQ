import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { EVENT_TYPE_ICON } from '@features/events/constants';
import { FinancialEvent } from '@/types/index';
import { formatDate } from '@utils/formatters';

type EventRowProps = {
  event: FinancialEvent;
  onPress: () => void;
};

export const EventRow = ({ event, onPress }: EventRowProps) => (
  <PressableScale onPress={onPress} >
    <Card className="flex-row items-center gap-3 mb-2">
      <View className="w-10 h-10 rounded-xl bg-primary-50 dark:bg-indigo-950 items-center justify-center">
        <Ionicons name={EVENT_TYPE_ICON[event.type] ?? 'calendar-outline'} size={20} color="#6366F1" />
      </View>
      <View className="flex-1">
        <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50" numberOfLines={1}>
          {event.company.ticker} · {event.title}
        </Text>
        <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          {formatDate(event.date)} · {event.type.toUpperCase()}
        </Text>
      </View>
      {event.status === 'upcoming' ? (
        <View className="px-2 py-0.5 rounded-full bg-primary-50 dark:bg-indigo-950">
          <Text className="text-xs font-medium text-primary-600">Soon</Text>
        </View>
      ) : event.earningsData?.beat !== undefined ? (
        <View className={`px-2 py-0.5 rounded-full ${event.earningsData.beat ? 'bg-green-50' : 'bg-red-50'}`}>
          <Text className={`text-xs font-medium ${event.earningsData.beat ? 'text-green-700' : 'text-red-600'}`}>
            {event.earningsData.beat ? 'Beat' : 'Miss'}
          </Text>
        </View>
      ) : null}
    </Card>
  </PressableScale>
);
