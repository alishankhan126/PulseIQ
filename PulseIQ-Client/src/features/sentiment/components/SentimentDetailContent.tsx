import React from 'react';
import { View, Text, Alert } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { SentimentData } from '@/types/index';
import { LEVEL_META, HEADLINE_SENTIMENT_ICON } from '@features/sentiment/constants';
import { ScoreGauge } from './ScoreGauge';
import { SentimentTrendChart } from './SentimentTrendChart';
import { SentimentDonutChart } from './SentimentDonutChart';
import { NewsSourceChart } from './NewsSourceChart';
import { formatDate } from '@utils/formatters';
import { shareContent } from '@utils/share';
import { PressableScale } from '@components/PressableScale';
import { useAuthStore } from '@features/auth/store/useAuthStore';

type SentimentDetailContentProps = {
  data: SentimentData;
  onRequireAuth?: () => void;
};

export const SentimentDetailContent = ({ data, onRequireAuth }: SentimentDetailContentProps) => {
  const tabBarPadding = useTabBarContentPadding();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const watchlist = useAuthStore(state => state.user?.watchlist ?? []);
  const addToWatchlist = useAuthStore(state => state.addToWatchlist);
  const removeFromWatchlist = useAuthStore(state => state.removeFromWatchlist);
  const meta = LEVEL_META[data.level];
  const isInWatchlist = watchlist.some(t => t.toUpperCase() === data.ticker.toUpperCase());
  const positiveCount = data.headlines.filter(h => h.sentiment === 'positive').length;
  const neutralCount = data.headlines.filter(h => h.sentiment === 'neutral').length;
  const negativeCount = data.headlines.filter(h => h.sentiment === 'negative').length;
  const vsMarket = data.score - data.marketAvgScore;

  const handleWatchlistToggle = async () => {
    if (!isAuthenticated) {
      onRequireAuth?.();
      return;
    }
    try {
      if (isInWatchlist) {
        await removeFromWatchlist(data.ticker);
      } else {
        await addToWatchlist(data.ticker);
      }
    } catch (error) {
      Alert.alert('Watchlist', String(error ?? 'Could not update your watchlist.'));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
      <AppScrollList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: tabBarPadding }}>
        <Card className="items-center py-6 gap-3">
          <View className="w-full flex-row justify-end gap-2 px-2 -mt-2">
            <PressableScale
              onPress={handleWatchlistToggle}
              className="p-2 rounded-full bg-zinc-100 dark:bg-zinc-800">
              <Ionicons
                name={isInWatchlist ? 'bookmark' : 'bookmark-outline'}
                size={16}
                color={isInWatchlist ? '#6366F1' : '#71717A'}
              />
            </PressableScale>
            <PressableScale
              onPress={() =>
                shareContent({ type: 'sentiment', ticker: data.ticker, score: data.score })
              }
              className="p-2 rounded-full bg-zinc-100 dark:bg-zinc-800">
              <Ionicons name="share-outline" size={16} color="#71717A" />
            </PressableScale>
          </View>
          <ScoreGauge score={data.score} size="lg" showLabel={false} />
          <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50">{data.ticker}</Text>
          <Text className="text-sm text-zinc-500 dark:text-zinc-400">{data.company}</Text>
          <View className="flex-row gap-2 mt-1 flex-wrap justify-center">
            <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full" style={{ backgroundColor: meta.bg }}>
              <Ionicons name={meta.icon} size={14} color={meta.color} />
              <Text style={{ color: meta.color, fontWeight: '700', fontSize: 13 }}>{meta.label}</Text>
            </View>
            <View
              className="flex-row items-center gap-1 px-3 py-1 rounded-full"
              style={{ backgroundColor: data.change24h >= 0 ? '#DCFCE7' : '#FEE2E2' }}>
              <Ionicons
                name={data.change24h >= 0 ? 'arrow-up' : 'arrow-down'}
                size={12}
                color={data.change24h >= 0 ? '#22C55E' : '#EF4444'}
              />
              <Text
                style={{
                  color: data.change24h >= 0 ? '#22C55E' : '#EF4444',
                  fontWeight: '600',
                  fontSize: 13,
                }}>
                {Math.abs(data.change24h)}% (24h)
              </Text>
            </View>
          </View>
          <View className="flex-row items-center gap-1 mt-1">
            <Ionicons name="time-outline" size={12} color="#A1A1AA" />
            <Text className="text-xs text-zinc-500 dark:text-zinc-400">
              {data.newsCount.toLocaleString()} articles · Updated{' '}
              {formatDate(data.updatedAt, { hour: 'numeric', minute: 'numeric', hour12: true })}
            </Text>
          </View>
        </Card>

        <SentimentTrendChart
          history={data.history}
          marketAvgScore={data.marketAvgScore}
          currentScore={data.score}
        />

        <SentimentDonutChart
          positive={positiveCount}
          neutral={neutralCount}
          negative={negativeCount}
        />

        <NewsSourceChart sources={data.sourceBreakdown} />

        <Card className="gap-3">
          <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
            Key Metrics
          </Text>
          <View className="flex-row flex-wrap gap-2">
            {[
              {
                label: 'Sentiment Score',
                value: `${data.score}/100`,
                sub: meta.label,
                color: meta.color,
                bg: meta.bg,
              },
              {
                label: 'vs Market Avg',
                value: `${vsMarket >= 0 ? '+' : ''}${vsMarket}`,
                sub: `Market ${data.marketAvgScore}`,
                color: vsMarket >= 0 ? '#15803D' : '#DC2626',
                bg: vsMarket >= 0 ? '#DCFCE7' : '#FEE2E2',
              },
              {
                label: '24h Change',
                value: `${data.change24h >= 0 ? '+' : ''}${data.change24h}%`,
                sub: 'Score momentum',
                color: data.change24h >= 0 ? '#22C55E' : '#EF4444',
                bg: data.change24h >= 0 ? '#DCFCE7' : '#FEE2E2',
              },
              {
                label: 'News Volume',
                value: data.newsCount.toLocaleString(),
                sub: 'Articles analyzed',
                color: '#6366F1',
                bg: '#EEF2FF',
              },
            ].map(metric => (
              <View
                key={metric.label}
                className="rounded-xl p-3"
                style={{ backgroundColor: metric.bg, width: '48%' }}>
                <Text className="text-xs text-zinc-500 dark:text-zinc-400">{metric.label}</Text>
                <Text className="text-lg font-bold mt-0.5" style={{ color: metric.color }}>
                  {metric.value}
                </Text>
                <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{metric.sub}</Text>
              </View>
            ))}
          </View>
        </Card>

        <Card className="gap-3">
          <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
            Recent Headlines
          </Text>
          {data.headlines.map((h, i) => {
            const hc = HEADLINE_SENTIMENT_ICON[h.sentiment];
            return (
              <View
                key={`${h.id}-${i}`}
                className={`flex-row items-start gap-3 ${i < data.headlines.length - 1 ? 'pb-3 border-b border-zinc-100 dark:border-zinc-800' : ''}`}>
                <Ionicons name={hc.icon} size={18} color={hc.color} style={{ marginTop: 2 }} />
                <View className="flex-1 gap-1">
                  <Text className="text-sm font-medium text-zinc-800 dark:text-zinc-200" numberOfLines={3}>
                    {h.title}
                  </Text>
                  <View className="flex-row items-center gap-2">
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">{h.source}</Text>
                    <Text className="text-xs text-zinc-300 dark:text-zinc-600">·</Text>
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400">{formatDate(h.date)}</Text>
                    <View className="px-1.5 py-0.5 rounded-full" style={{ backgroundColor: hc.bg }}>
                      <Text
                        style={{
                          color: hc.color,
                          fontSize: 10,
                          fontWeight: '600',
                          textTransform: 'capitalize',
                        }}>
                        {h.sentiment}
                      </Text>
                    </View>
                  </View>
                </View>
              </View>
            );
          })}
        </Card>
      </AppScrollList>
    </SafeAreaView>
  );
};
