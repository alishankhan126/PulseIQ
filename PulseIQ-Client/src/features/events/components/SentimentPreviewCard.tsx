import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { ScoreGauge } from '@features/sentiment/components';
import { LEVEL_META } from '@features/sentiment/constants';
import { SentimentData } from '@/types/index';

type SentimentPreviewCardProps = {
  sentiment: SentimentData;
  onViewFull: () => void;
};

const MINI_CHART_HEIGHT = 40;

export const SentimentPreviewCard = ({ sentiment, onViewFull }: SentimentPreviewCardProps) => {
  const meta = LEVEL_META[sentiment.level];
  const isPositive = sentiment.change24h >= 0;

  return (
    <Card className="gap-3">
      <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
        Sentiment Preview
      </Text>

      <View className="flex-row items-center gap-4">
        <ScoreGauge score={sentiment.score} size="sm" showLabel={false} />
        <View className="flex-1 gap-1">
          <View className="flex-row items-center gap-1.5">
            <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: meta.bg }}>
              <Text style={{ color: meta.color, fontSize: 11, fontWeight: '700' }}>{meta.label}</Text>
            </View>
            <View className="flex-row items-center gap-0.5">
              <Ionicons
                name={isPositive ? 'arrow-up' : 'arrow-down'}
                size={12}
                color={isPositive ? '#22C55E' : '#EF4444'}
              />
              <Text
                className="text-xs font-semibold"
                style={{ color: isPositive ? '#22C55E' : '#EF4444' }}>
                {Math.abs(sentiment.change24h)}% 24h
              </Text>
            </View>
          </View>
          <Text className="text-xs text-zinc-500 dark:text-zinc-400">
            {sentiment.newsCount.toLocaleString()} articles analyzed
          </Text>
        </View>
      </View>

      <View className="gap-1">
        <Text className="text-xs text-zinc-500 dark:text-zinc-400">7-day trend</Text>
        <View className="flex-row items-end justify-between gap-1" style={{ height: MINI_CHART_HEIGHT + 4 }}>
          {sentiment.history.map((point, i) => {
            const barH = (point.score / 100) * MINI_CHART_HEIGHT;
            const isLast = i === sentiment.history.length - 1;
            return (
              <View
                key={point.date}
                style={{
                  flex: 1,
                  height: barH,
                  backgroundColor: isLast ? '#6366F1' : '#C7D2FE',
                  borderRadius: 2,
                  minHeight: 4,
                }}
              />
            );
          })}
        </View>
      </View>

      <PressableScale
        onPress={onViewFull}
        
        className="flex-row items-center justify-center gap-2 py-3 rounded-xl bg-zinc-100 dark:bg-zinc-800">
        <Ionicons name="pulse-outline" size={16} color="#6366F1" />
        <Text className="text-sm font-semibold text-primary-600">View full analysis</Text>
        <Ionicons name="chevron-forward" size={16} color="#6366F1" />
      </PressableScale>
    </Card>
  );
};
