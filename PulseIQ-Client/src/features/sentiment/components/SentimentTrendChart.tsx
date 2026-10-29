import React from 'react';
import { View, Text } from 'react-native';
import { Card } from '@components/Card';
import { SentimentHistoryPoint } from '@/types/index';

type SentimentTrendChartProps = {
  history: SentimentHistoryPoint[];
  marketAvgScore: number;
  currentScore: number;
};

const CHART_HEIGHT = 120;

const formatAxisLabel = (date: string): string => {
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return date.replace('Feb ', '');
  }
  return String(parsed.getDate());
};

export const SentimentTrendChart = ({
  history,
  marketAvgScore,
  currentScore,
}: SentimentTrendChartProps) => {
  const avgLineH = (marketAvgScore / 100) * CHART_HEIGHT;

  return (
    <Card className="gap-3">
      <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
        Sentiment Trend (7D)
      </Text>
      <View className="flex-row items-center justify-between">
        <View className="flex-row items-center gap-1.5">
          <View style={{ width: 10, height: 10, borderRadius: 2, backgroundColor: '#6366F1' }} />
          <Text className="text-xs text-zinc-500 dark:text-zinc-400">{currentScore} today</Text>
        </View>
        <View className="flex-row items-center gap-1.5">
          <View
            style={{
              width: 16,
              height: 2,
              backgroundColor: '#A1A1AA',
              borderStyle: 'dashed',
            }}
          />
          <Text className="text-xs text-zinc-500 dark:text-zinc-400">
            Market avg {marketAvgScore}
          </Text>
        </View>
      </View>
      <View className="relative" style={{ height: CHART_HEIGHT + 28 }}>
        <View
          className="absolute left-0 right-0 flex-row items-center"
          style={{ top: CHART_HEIGHT - avgLineH, zIndex: 0 }}>
          <View className="flex-1 border-t border-dashed border-zinc-300 dark:border-zinc-600" />
        </View>
        <View className="flex-row justify-between items-end flex-1" style={{ height: CHART_HEIGHT }}>
          {history.map((point, i) => {
            const barH = (point.score / 100) * CHART_HEIGHT;
            const isLast = i === history.length - 1;
            return (
              <View key={`bar-${i}-${point.date}`} className="items-center flex-1 gap-1">
                <Text className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">
                  {point.score}
                </Text>
                <View
                  style={{
                    width: 22,
                    height: barH,
                    backgroundColor: isLast ? '#6366F1' : '#C7D2FE',
                    borderRadius: 4,
                  }}
                />
              </View>
            );
          })}
        </View>
        <View className="flex-row justify-between mt-2">
          {history.map((point, i) => (
            <Text
              key={`label-${i}-${point.date}`}
              className="text-xs text-zinc-500 dark:text-zinc-400 flex-1 text-center">
              {formatAxisLabel(point.date)}
            </Text>
          ))}
        </View>
      </View>
    </Card>
  );
};
