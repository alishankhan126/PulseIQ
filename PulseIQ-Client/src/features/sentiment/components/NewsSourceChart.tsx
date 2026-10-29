import React from 'react';
import { View, Text } from 'react-native';
import { Card } from '@components/Card';
import { SentimentSourceBreakdown } from '@/types/index';

type NewsSourceChartProps = {
  sources: SentimentSourceBreakdown[];
};

export const NewsSourceChart = ({ sources }: NewsSourceChartProps) => {
  const maxTotal = Math.max(
    ...sources.map(s => s.positive + s.neutral + s.negative),
    1,
  );

  return (
    <Card className="gap-3">
      <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
        News by Source
      </Text>
      {sources.map(row => {
        const total = row.positive + row.neutral + row.negative;
        const barWidth = (total / maxTotal) * 100;

        return (
          <View key={row.source} className="gap-1.5">
            <View className="flex-row justify-between">
              <Text className="text-sm font-medium text-zinc-800 dark:text-zinc-200">
                {row.source}
              </Text>
              <Text className="text-xs text-zinc-500 dark:text-zinc-400">{total} articles</Text>
            </View>
            <View className="h-2.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
              <View className="flex-row h-full" style={{ width: `${barWidth}%` }}>
                {row.positive > 0 && (
                  <View style={{ flex: row.positive, backgroundColor: '#22C55E' }} />
                )}
                {row.neutral > 0 && (
                  <View style={{ flex: row.neutral, backgroundColor: '#9CA3AF' }} />
                )}
                {row.negative > 0 && (
                  <View style={{ flex: row.negative, backgroundColor: '#EF4444' }} />
                )}
              </View>
            </View>
          </View>
        );
      })}
      <View className="flex-row gap-4 pt-1">
        {[
          { label: 'Positive', color: '#22C55E' },
          { label: 'Neutral', color: '#9CA3AF' },
          { label: 'Negative', color: '#EF4444' },
        ].map(item => (
          <View key={item.label} className="flex-row items-center gap-1">
            <View style={{ width: 8, height: 8, borderRadius: 2, backgroundColor: item.color }} />
            <Text className="text-xs text-zinc-500 dark:text-zinc-400">{item.label}</Text>
          </View>
        ))}
      </View>
    </Card>
  );
};
