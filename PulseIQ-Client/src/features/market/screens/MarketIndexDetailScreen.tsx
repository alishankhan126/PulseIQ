import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { View, Text, useWindowDimensions } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { Skeleton } from '@components/Skeleton/Skeleton';
import { PriceLineChart } from '@components/charts/PriceLineChart';
import { PressableScale } from '@components/PressableScale';
import { MarketIndexDetailScreenProps } from '@navigation/types';
import { MarketHistoryPoint, MarketRange as RangeKey } from '@/types/index';
import { marketService } from '@services/data';
import { useMarketIndicesStore } from '@features/market/store/useMarketIndicesStore';
import { formatDate } from '@utils/formatters';

const RANGES: { key: RangeKey; label: string }[] = [
  { key: '1d', label: '1D' },
  { key: '5d', label: '5D' },
  { key: '1mo', label: '1M' },
  { key: '3mo', label: '3M' },
];

const formatAxisDate = (iso: string, range: RangeKey): string => {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '';
  if (range === '1d') {
    return date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit', hour12: false });
  }
  return date.toLocaleDateString(undefined, { month: 'numeric', day: 'numeric' });
};

export const MarketIndexDetailScreen = ({ route }: MarketIndexDetailScreenProps) => {
  const { symbol, name } = route.params;
  const { width } = useWindowDimensions();
  const chartWidth = Math.min(width - 72, 360);
  const indices = useMarketIndicesStore(state => state.marketIndices);
  const fallback = indices.find(row => row.symbol === symbol);

  const [range, setRange] = useState<RangeKey>('5d');
  const [points, setPoints] = useState<MarketHistoryPoint[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadHistory = useCallback(
    async (nextRange: RangeKey) => {
      setIsLoading(true);
      setError(null);
      try {
        const response = await marketService.getHistory(symbol, nextRange);
        setPoints(response.points);
      } catch (err) {
        setPoints([]);
        setError(err instanceof Error ? err.message : 'Unable to load price history');
      } finally {
        setIsLoading(false);
      }
    },
    [symbol],
  );

  useEffect(() => {
    loadHistory(range);
  }, [loadHistory, range]);

  const closes = useMemo(() => points.map(point => point.close), [points]);
  const stats = useMemo(() => {
    if (closes.length === 0) return null;
    const first = closes[0];
    const last = closes[closes.length - 1];
    const high = Math.max(...closes);
    const low = Math.min(...closes);
    const change = last - first;
    const changePercent = first ? (change / first) * 100 : 0;
    return { first, last, high, low, change, changePercent };
  }, [closes]);

  const isPositive = (stats?.changePercent ?? fallback?.changePercent ?? 0) >= 0;
  const displayValue = stats?.last ?? fallback?.value ?? 0;
  const displayChange = stats?.change ?? fallback?.change ?? 0;
  const displayChangePercent = stats?.changePercent ?? fallback?.changePercent ?? 0;
  const axisLabels = useMemo(() => {
    if (points.length === 0) return [] as { label: string; index: number }[];
    const count = Math.min(4, points.length);
    const step = (points.length - 1) / Math.max(count - 1, 1);
    return Array.from({ length: count }, (_, i) => {
      const index = Math.round(i * step);
      return { label: formatAxisDate(points[index].date, range), index };
    });
  }, [points, range]);

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
      <AppScrollList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, gap: 16 }}>
        <Card className="gap-3">
          <View className="flex-row items-start justify-between">
            <View className="flex-1 gap-1">
              <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
                {name ?? symbol}
              </Text>
              <Text className="text-3xl font-bold text-zinc-900 dark:text-zinc-50">
                {displayValue.toLocaleString(undefined, { maximumFractionDigits: 3 })}
              </Text>
              <View className="flex-row items-center gap-1.5">
                <Ionicons
                  name={isPositive ? 'trending-up' : 'trending-down'}
                  size={16}
                  color={isPositive ? '#22C55E' : '#EF4444'}
                />
                <Text
                  className="text-sm font-semibold"
                  style={{ color: isPositive ? '#22C55E' : '#EF4444' }}>
                  {displayChange >= 0 ? '+' : ''}
                  {displayChange.toLocaleString(undefined, { maximumFractionDigits: 3 })} (
                  {displayChangePercent >= 0 ? '+' : ''}
                  {displayChangePercent.toFixed(2)}%)
                </Text>
              </View>
            </View>
            <View className="items-center justify-center w-14 h-14 rounded-2xl bg-indigo-50 dark:bg-indigo-950">
              <Ionicons name="stats-chart" size={22} color="#6366F1" />
            </View>
          </View>

          <View className="flex-row gap-1.5">
            {RANGES.map(option => {
              const active = option.key === range;
              return (
                <PressableScale
                  key={option.key}
                  onPress={() => setRange(option.key)}
                  className={`flex-1 py-2 rounded-full items-center ${
                    active
                      ? 'bg-indigo-600'
                      : 'bg-zinc-100 dark:bg-zinc-800'
                  }`}>
                  <Text
                    className={`text-xs font-semibold ${
                      active ? 'text-white' : 'text-zinc-600 dark:text-zinc-300'
                    }`}>
                    {option.label}
                  </Text>
                </PressableScale>
              );
            })}
          </View>

          {isLoading ? (
            <Skeleton width="100%" height={160} borderRadius={12} />
          ) : error ? (
            <View className="h-[160px] items-center justify-center gap-2">
              <Ionicons name="cloud-offline-outline" size={28} color="#A1A1AA" />
              <Text className="text-sm text-zinc-500 dark:text-zinc-400 text-center px-4">
                {error}
              </Text>
            </View>
          ) : (
            <View className="items-center">
              <PriceLineChart
                values={closes}
                changePercent={displayChangePercent}
                width={chartWidth}
                height={160}
              />
              <View className="w-full flex-row justify-between mt-1">
                {axisLabels.map(item => (
                  <Text
                    key={`${item.label}-${item.index}`}
                    className="text-[10px] text-zinc-400 dark:text-zinc-500">
                    {item.label}
                  </Text>
                ))}
              </View>
            </View>
          )}
        </Card>

        {stats && (
          <Card className="gap-3">
            <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
              Range Stats
            </Text>
            <View className="flex-row flex-wrap gap-2">
              {[
                { label: 'Open', value: stats.first },
                { label: 'Close', value: stats.last },
                { label: 'High', value: stats.high },
                { label: 'Low', value: stats.low },
              ].map(metric => (
                <View
                  key={metric.label}
                  className="rounded-xl p-3 bg-zinc-100 dark:bg-zinc-900"
                  style={{ width: '48%' }}>
                  <Text className="text-xs text-zinc-500 dark:text-zinc-400">{metric.label}</Text>
                  <Text className="text-base font-bold text-zinc-900 dark:text-zinc-50 mt-0.5">
                    {metric.value.toLocaleString(undefined, { maximumFractionDigits: 3 })}
                  </Text>
                </View>
              ))}
            </View>
          </Card>
        )}

        <Card className="gap-2">
          <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
            About this index
          </Text>
          <Text className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed">
            {name ?? symbol} tracks real-time market performance. Values stream from live market
            data and refresh when you pull to refresh on the dashboard.
          </Text>
          {fallback?.asOf ? (
            <Text className="text-xs text-zinc-400 dark:text-zinc-500">
              Last quote · {formatDate(fallback.asOf, { hour: 'numeric', minute: 'numeric', hour12: true })}
            </Text>
          ) : null}
        </Card>
      </AppScrollList>
    </SafeAreaView>
  );
};
