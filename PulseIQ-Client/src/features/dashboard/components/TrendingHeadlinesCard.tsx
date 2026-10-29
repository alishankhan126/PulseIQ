import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { SectionHeader } from '@components/charts';
import { TrendingHeadline } from '@features/dashboard/data/dashboardSelectors';

type TrendingHeadlinesCardProps = {
  headlines: TrendingHeadline[];
  onHeadlinePress: (ticker: string) => void;
};

export const TrendingHeadlinesCard = ({ headlines, onHeadlinePress }: TrendingHeadlinesCardProps) => (
  <View className="gap-3">
    <SectionHeader icon="newspaper-outline" title="Trending Headlines" />
    <Card className="gap-0 p-0 overflow-hidden rounded-3xl">
      {headlines.map((h, i) => (
        <PressableScale
          key={h.id}
          onPress={() => onHeadlinePress(h.ticker)}
          className={`flex-row items-start gap-3 p-3 ${
            i < headlines.length - 1 ? 'border-b border-zinc-100 dark:border-zinc-800' : ''
          }`}>
          <View className="px-1.5 py-0.5 rounded bg-primary-50 dark:bg-indigo-950">
            <Text className="text-xs font-bold text-primary-600">{h.ticker}</Text>
          </View>
          <View className="flex-1 gap-0.5">
            <Text className="text-sm font-medium text-zinc-800 dark:text-zinc-200" numberOfLines={2}>
              {h.title}
            </Text>
            <Text className="text-xs text-zinc-500 dark:text-zinc-400">{h.source}</Text>
          </View>
          <Ionicons name="chevron-forward" size={14} color="#D4D4D8" style={{ marginTop: 4 }} />
        </PressableScale>
      ))}
    </Card>
  </View>
);
