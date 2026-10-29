import React from 'react';
import { View, Text } from 'react-native';
import { Card } from '@components/Card';

type SentimentDonutChartProps = {
  positive: number;
  neutral: number;
  negative: number;
};

const SEGMENTS = [
  { key: 'positive' as const, label: 'Positive', color: '#22C55E', bg: '#DCFCE7' },
  { key: 'neutral' as const, label: 'Neutral', color: '#9CA3AF', bg: '#F4F4F5' },
  { key: 'negative' as const, label: 'Negative', color: '#EF4444', bg: '#FEE2E2' },
];

export const SentimentDonutChart = ({ positive, neutral, negative }: SentimentDonutChartProps) => {
  const total = positive + neutral + negative;
  const counts = { positive, neutral, negative };

  return (
    <Card className="gap-4">
      <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
        Sentiment Distribution
      </Text>
      <View className="flex-row items-center gap-5">
        <View
          style={{
            width: 100,
            height: 100,
            borderRadius: 50,
            overflow: 'hidden',
            flexDirection: 'row',
          }}>
          {SEGMENTS.map(seg => {
            const pct = total > 0 ? (counts[seg.key] / total) * 100 : 0;
            if (pct === 0) return null;
            return (
              <View
                key={seg.key}
                style={{ flex: pct, backgroundColor: seg.color, minWidth: pct > 0 ? 4 : 0 }}
              />
            );
          })}
        </View>
        <View className="flex-1 gap-3">
          {SEGMENTS.map(seg => {
            const count = counts[seg.key];
            const pct = total > 0 ? (count / total) * 100 : 0;
            return (
              <View key={seg.key} className="gap-1">
                <View className="flex-row justify-between">
                  <Text className="text-sm font-medium" style={{ color: seg.color }}>
                    {seg.label}
                  </Text>
                  <Text className="text-sm text-zinc-500 dark:text-zinc-400">
                    {count}/{total} ({pct.toFixed(0)}%)
                  </Text>
                </View>
                <View className="h-1.5 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
                  <View
                    className="h-full rounded-full"
                    style={{ width: `${pct}%`, backgroundColor: seg.color }}
                  />
                </View>
              </View>
            );
          })}
        </View>
      </View>
    </Card>
  );
};
