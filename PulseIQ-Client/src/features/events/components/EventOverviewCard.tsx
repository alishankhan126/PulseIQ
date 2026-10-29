import React from 'react';
import { View, Text } from 'react-native';
import { Card } from '@components/Card';
import { FinancialEvent } from '@/types/index';
import { formatDate } from '@utils/formatters';

type EventOverviewCardProps = {
  event: FinancialEvent;
};

export const EventOverviewCard = ({ event }: EventOverviewCardProps) => (
  <Card className="gap-3">
    <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
      Event Overview
    </Text>
    <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{event.title}</Text>
    <Text className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{event.description}</Text>
    {event.company.description && (
      <View className="bg-zinc-50 dark:bg-zinc-900 rounded-xl p-3">
        <Text className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">About {event.company.name}</Text>
        <Text className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
          {event.company.description}
        </Text>
      </View>
    )}
    <View className="pt-2 border-t border-zinc-100 dark:border-zinc-800 gap-2">
      {[
        { label: 'Date', value: formatDate(event.date, { month: 'long', day: 'numeric', year: 'numeric' }) },
        { label: 'Sector', value: event.company.sector.replace('_', ' ') },
        { label: 'Exchange', value: event.company.exchange },
      ].map(row => (
        <View key={row.label} className="flex-row justify-between">
          <Text className="text-xs text-zinc-500 dark:text-zinc-400">{row.label}</Text>
          <Text className="text-xs font-medium text-zinc-700 dark:text-zinc-300 capitalize">{row.value}</Text>
        </View>
      ))}
    </View>
  </Card>
);
