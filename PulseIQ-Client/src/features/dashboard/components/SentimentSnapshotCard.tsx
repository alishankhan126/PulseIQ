import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { FadeInView, MiniBarChart } from '@components/charts';
import { SentimentData } from '@/types/index';
import { LEVEL_META } from '@features/sentiment/constants';

type SentimentSnapshotCardProps = {
  data: SentimentData;
  onPress: () => void;
  staggerIndex?: number;
};

export const SentimentSnapshotCard = ({
  data,
  onPress,
  staggerIndex = 0,
}: SentimentSnapshotCardProps) => {
  const isPositive = data.change24h >= 0;
  const meta = LEVEL_META[data.level];
  const historyScores = data.history?.map(h => h.score) ?? [];

  return (
    <FadeInView delay={staggerIndex * 60} style={{ width: '48%' }}>
      <PressableScale
        onPress={onPress}
        className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 px-3 py-2.5">
        <View className="flex-row items-center gap-2">
          <Ionicons name={meta.icon as string} size={14} color={meta.color} />
          <View className="flex-1">
            <Text className="text-xs font-bold text-zinc-900 dark:text-zinc-50">{data.ticker}</Text>
            <Text className="text-xs text-zinc-500 dark:text-zinc-400">{data.score}/100</Text>
          </View>
          <View className="items-end gap-0.5">
            <View className="flex-row items-center gap-0.5">
              <Ionicons
                name={isPositive ? 'trending-up' : 'trending-down'}
                size={10}
                color={isPositive ? '#22C55E' : '#EF4444'}
              />
              <Text className={`text-xs font-semibold ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                {isPositive ? '+' : ''}
                {data.change24h}%
              </Text>
            </View>
            <MiniBarChart
              values={historyScores.length > 0 ? historyScores : undefined}
              score={data.score}
              width={44}
              height={18}
              barCount={5}
            />
          </View>
        </View>
      </PressableScale>
    </FadeInView>
  );
};
