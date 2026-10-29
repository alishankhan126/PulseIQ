import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { FinancialEvent } from '@/types/index';
import { STATUS_STYLE } from '@features/events/constants';
import { formatDate } from '@utils/formatters';

type EventStatusBannerProps = {
  event: FinancialEvent;
};

const getDaysUntil = (dateStr: string): number => {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(dateStr);
  target.setHours(0, 0, 0, 0);
  return Math.ceil((target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
};

export const EventStatusBanner = ({ event }: EventStatusBannerProps) => {
  const style = STATUS_STYLE[event.status];
  const daysUntil = getDaysUntil(event.date);

  return (
    <Card className="flex-row items-center justify-between py-3 px-4">
      <View className="flex-row items-center gap-2">
        <View className="px-2.5 py-1 rounded-full flex-row items-center gap-1.5" style={{ backgroundColor: style.bg }}>
          <Ionicons name={style.icon} size={14} color={style.text} />
          <Text style={{ color: style.text, fontWeight: '700', fontSize: 13, textTransform: 'capitalize' }}>
            {event.status}
          </Text>
        </View>
        {event.status === 'upcoming' && daysUntil > 0 && (
          <Text className="text-sm font-semibold text-zinc-700 dark:text-zinc-300">
            {daysUntil} {daysUntil === 1 ? 'day' : 'days'} away
          </Text>
        )}
        {event.status === 'upcoming' && daysUntil <= 0 && (
          <Text className="text-sm font-semibold text-primary-600">Today</Text>
        )}
      </View>
      <View className="flex-row items-center gap-1">
        <Ionicons name="calendar-outline" size={14} color="#A1A1AA" />
        <Text className="text-xs text-zinc-500 dark:text-zinc-400">
          {formatDate(event.date, { month: 'short', day: 'numeric', year: 'numeric' })}
        </Text>
      </View>
    </Card>
  );
};
