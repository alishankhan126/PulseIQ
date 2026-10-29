import React, { useState, useEffect, useMemo } from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text, FlatList } from 'react-native';
import { PulseRefreshControl } from '@components/PulseRefreshControl/PulseRefreshControl';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { Skeleton, SkeletonSentimentRow } from '@components/Skeleton/Skeleton';
import { SentimentScreenProps } from '@navigation/types';
import { useSentimentStore } from '@features/sentiment/store/useSentimentStore';
import { LEVEL_META, getLevelFromScore } from '@features/sentiment/constants';
import { ScoreGauge } from '@features/sentiment/components';
import { EmptyState } from '@components/EmptyState/EmptyState';
import { SentimentData } from '@/types/index';

type SentimentFilter = 'all' | 'bullish' | 'bearish';

const parseSentimentFilter = (value?: string): SentimentFilter => {
  if (value === 'bullish' || value === 'bearish') return value;
  return 'all';
};

const OverallMoodBar = ({ score, sentiment }: { score: number; sentiment: SentimentData[] }) => {
  const meta = LEVEL_META[getLevelFromScore(score)];
  const totalNews = sentiment.reduce((s, d) => s + d.newsCount, 0);

  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between">
        <View className="flex-1">
          <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
            Overall Market Mood
          </Text>
          <View className="flex-row items-center gap-2 mt-1">
            <Ionicons name={meta.icon} size={18} color={meta.color} />
            <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50">{meta.label}</Text>
          </View>
        </View>
        <ScoreGauge score={score} />
      </View>
      <View className="h-2 rounded-full bg-zinc-100 dark:bg-zinc-800 overflow-hidden">
        <View className="h-full rounded-full" style={{ width: `${score}%`, backgroundColor: meta.color }} />
      </View>
      <View className="flex-row justify-between">
        <Text className="text-xs text-red-500 font-medium">Bearish</Text>
        <Text className="text-xs text-zinc-500 dark:text-zinc-400">Neutral</Text>
        <Text className="text-xs text-green-500 font-medium">Bullish</Text>
      </View>
      <Text className="text-xs text-zinc-500 dark:text-zinc-400">
          Based on a transparent tone-and-trend score across{' '}
          {totalNews.toLocaleString()} recent news headlines
          across {sentiment.length} companies
      </Text>
    </Card>
  );
};

const SentimentCard = ({ data, onPress }: { data: SentimentData; onPress: () => void }) => {
  const meta = LEVEL_META[data.level];
  const isPositive = data.change24h >= 0;

  return (
    <PressableScale onPress={onPress} >
      <Card className="flex-row items-center gap-3 mb-2.5">
        <ScoreGauge score={data.score} size="sm" showLabel={false} />
        <View className="flex-1">
          <View className="flex-row items-center gap-1.5 mb-0.5">
            <Text className="text-sm font-bold text-zinc-900 dark:text-zinc-50">{data.ticker}</Text>
            <View className="px-1.5 py-0.5 rounded-full" style={{ backgroundColor: meta.bg }}>
              <Text style={{ color: meta.color, fontSize: 10, fontWeight: '600' }}>{meta.label}</Text>
            </View>
          </View>
          <Text className="text-xs text-zinc-500 dark:text-zinc-400">{data.company}</Text>
          <View className="flex-row items-center gap-1 mt-0.5">
            <Ionicons name="newspaper-outline" size={10} color="#A1A1AA" />
            <Text className="text-xs text-zinc-500 dark:text-zinc-400">{data.newsCount} articles</Text>
          </View>
        </View>
        <View className="items-end gap-0.5">
          <View className="flex-row items-center gap-0.5">
            <Ionicons name={isPositive ? 'arrow-up' : 'arrow-down'} size={12} color={isPositive ? '#22C55E' : '#EF4444'} />
            <Text className="text-sm font-bold" style={{ color: isPositive ? '#22C55E' : '#EF4444' }}>
              {Math.abs(data.change24h)}%
            </Text>
          </View>
          <Text className="text-xs text-zinc-500 dark:text-zinc-400">24h</Text>
        </View>
      </Card>
    </PressableScale>
  );
};

const FILTER_META: { key: SentimentFilter; label: string; icon: string }[] = [
  { key: 'all', label: 'All', icon: 'list-outline' },
  { key: 'bullish', label: 'Bullish', icon: 'trending-up-outline' },
  { key: 'bearish', label: 'Bearish', icon: 'trending-down-outline' },
];

export const SentimentScreen = ({ navigation, route }: SentimentScreenProps) => {
  const tabBarPadding = useTabBarContentPadding();
  const sentiment = useSentimentStore(state => state.sentiment);
  const loadSentiment = useSentimentStore(state => state.loadSentiment);
  const refreshSentiment = useSentimentStore(state => state.refreshSentiment);
  const isLoading = useSentimentStore(state => state.isLoading);
  const error = useSentimentStore(state => state.error);
  const [filter, setFilter] = useState<SentimentFilter>(() =>
    parseSentimentFilter(route.params?.filter),
  );

  useEffect(() => {
    if (route.params?.filter !== undefined) {
      setFilter(parseSentimentFilter(route.params.filter));
    }
  }, [route.params?.filter]);

  useEffect(() => {
    loadSentiment();
  }, [loadSentiment]);

  const overallScore = useMemo(
    () => (sentiment.length > 0 ? Math.round(sentiment.reduce((sum, item) => sum + item.score, 0) / sentiment.length) : 50),
    [sentiment],
  );

  const displayed = useMemo(() => {
    if (filter === 'bullish') {
      return sentiment.filter(item => item.level === 'positive' || item.level === 'very_positive').sort((a, b) => b.score - a.score);
    }
    if (filter === 'bearish') {
      return sentiment.filter(item => item.level === 'negative' || item.level === 'very_negative').sort((a, b) => a.score - b.score);
    }
    return sentiment;
  }, [filter, sentiment]);
  const showInitialLoading = isLoading && sentiment.length === 0 && !error;

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950">
      <FlatList
        data={displayed}
        keyExtractor={item => item.ticker}
        showsVerticalScrollIndicator={false}
        refreshControl={<PulseRefreshControl refreshing={isLoading} onRefresh={refreshSentiment} />}
        contentContainerStyle={{ paddingBottom: tabBarPadding }}
        ListHeaderComponent={
          <View className="px-5 pt-4 pb-2 gap-4">
            <View>
              <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Sentiment Analysis</Text>
              <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                  Live news tone + 5-day price trend
              </Text>
            </View>

            {showInitialLoading ? (
              <View className="gap-3 rounded-2xl bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-800 px-4 py-5">
                <View className="gap-1">
                  <Skeleton width={120} height={10} />
                  <Skeleton width={100} height={18} />
                </View>
                <Skeleton width="100%" height={8} borderRadius={4} />
                <View className="flex-row justify-between">
                  <Skeleton width={50} height={10} />
                  <Skeleton width={50} height={10} />
                  <Skeleton width={50} height={10} />
                </View>
              </View>
            ) : (
              <OverallMoodBar score={overallScore} sentiment={sentiment} />
            )}

            <View className="flex-row gap-2">
              {FILTER_META.map(f => {
                const active = filter === f.key;
                return (
                  <PressableScale
                    key={f.key}
                    onPress={() => setFilter(f.key)}
                    className={`flex-1 py-2 rounded-xl border flex-row items-center justify-center gap-1.5 ${
                      active
                        ? 'bg-primary-500 border-primary-500'
                        : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700'
                    }`}>
                    <Ionicons name={f.icon} size={13} color={active ? '#fff' : '#71717A'} />
                    <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-zinc-500 dark:text-zinc-400'}`}>
                      {f.label}
                    </Text>
                  </PressableScale>
                );
              })}
            </View>

            {showInitialLoading ? null : (
              <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
                Stocks ({displayed.length})
              </Text>
            )}
          </View>
        }
        renderItem={({ item }) => (
          <View className="px-5">
            <SentimentCard
              data={item}
              onPress={() => navigation.navigate('SentimentDetail', { ticker: item.ticker })}
            />
          </View>
        )}
        ListFooterComponent={showInitialLoading ? (
          <View className="px-5 gap-0">
            {[1, 2, 3, 4, 5].map(i => <SkeletonSentimentRow key={i} />)}
          </View>
        ) : null}
        ListEmptyComponent={!showInitialLoading ? (
          error ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Unable to load sentiment"
              subtitle={error}
              actionLabel="Retry"
              onAction={refreshSentiment}
            />
          ) : (
            <EmptyState
              icon="pulse-outline"
              title="No sentiment data"
              subtitle="Sentiment analysis will appear here once data is available."
            />
          )
        ) : null}
      />
    </SafeAreaView>
  );
};
