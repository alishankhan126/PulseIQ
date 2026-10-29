import React, { useState } from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text, Alert } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { Button } from '@components/Button';
import { GradientProgressBar, SectionHeader } from '@components/charts';
import { SentimentData } from '@/types/index';
import { gradientForScore } from '@theme/gradients';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { WatchlistPickerModal } from './WatchlistPickerModal';

type WatchlistSectionProps = {
  items: SentimentData[];
  available: SentimentData[];
  isAuthenticated: boolean;
  onTickerPress: (ticker: string) => void;
  onSignInPress: () => void;
};

export const WatchlistSection = ({
  items,
  available,
  isAuthenticated,
  onTickerPress,
  onSignInPress,
}: WatchlistSectionProps) => {
  const watchlist = useAuthStore(state => state.user?.watchlist ?? []);
  const addToWatchlist = useAuthStore(state => state.addToWatchlist);
  const removeFromWatchlist = useAuthStore(state => state.removeFromWatchlist);
  const [pickerOpen, setPickerOpen] = useState(false);

  const handleRemove = async (ticker: string) => {
    try {
      await removeFromWatchlist(ticker);
    } catch (error) {
      Alert.alert('Watchlist', String(error ?? 'Could not update your watchlist.'));
    }
  };

  const handleAdd = async (ticker: string) => {
    try {
      await addToWatchlist(ticker);
    } catch (error) {
      Alert.alert('Watchlist', String(error ?? 'Could not update your watchlist.'));
    }
  };

  const watchedSet = new Set(watchlist.map(t => t.toUpperCase()));
  const hasWatchlist = watchedSet.size > 0;

  const watchCards = isAuthenticated
    ? [
        ...items.map(item => ({ type: 'sentiment' as const, key: item.ticker, item })),
        ...watchlist
          .filter(t => !items.some(item => item.ticker.toUpperCase() === t.toUpperCase()))
          .map(ticker => ({ type: 'stub' as const, key: ticker, ticker })),
        { type: 'add' as const, key: '__add__' },
      ]
    : [];

  return (
    <View className="gap-3">
      <SectionHeader
        icon="bookmark-outline"
        title="Your Watchlist"
        actionLabel={isAuthenticated ? (hasWatchlist ? 'Edit' : 'Add') : undefined}
        onActionPress={isAuthenticated ? () => setPickerOpen(true) : undefined}
      />

      {isAuthenticated && hasWatchlist ? (
        <FlashList
          horizontal
          data={watchCards}
          keyExtractor={entry => entry.key}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10 }}
          renderItem={({ item: entry }) => {
            if (entry.type === 'sentiment') {
              const item = entry.item;
              const isPositive = item.change24h >= 0;
              const barColors = gradientForScore(item.score);
              return (
                <View className="relative">
                  <PressableScale
                    onPress={() => onTickerPress(item.ticker)}
                    onLongPress={() => handleRemove(item.ticker)}
                    className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 px-4 py-3 pr-8"
                    style={{ minWidth: 128 }}>
                    <View className="flex-row items-center justify-between">
                      <Text className="text-sm font-bold text-zinc-900 dark:text-zinc-50">
                        {item.ticker}
                      </Text>
                      <Ionicons
                        name={isPositive ? 'trending-up' : 'trending-down'}
                        size={14}
                        color={isPositive ? '#22C55E' : '#EF4444'}
                      />
                    </View>
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
                      {item.score}/100
                    </Text>
                    <View className="mt-2">
                      <GradientProgressBar progress={item.score} colors={barColors} height={4} />
                    </View>
                    <Text
                      className={`text-xs font-semibold mt-1.5 ${
                        isPositive ? 'text-green-500' : 'text-red-500'
                      }`}>
                      {isPositive ? '+' : ''}
                      {item.change24h}% 24h
                    </Text>
                  </PressableScale>
                  <PressableScale
                    onPress={() => handleRemove(item.ticker)}
                    className="absolute top-1.5 right-1.5 w-6 h-6 rounded-full bg-zinc-100 dark:bg-zinc-800 items-center justify-center">
                    <Ionicons name="close" size={12} color="#71717A" />
                  </PressableScale>
                </View>
              );
            }

            if (entry.type === 'stub') {
              return (
                <PressableScale
                  onPress={() => onTickerPress(entry.ticker)}
                  onLongPress={() => handleRemove(entry.ticker)}
                  className="bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-200 dark:border-zinc-700 px-4 py-3 items-center justify-center"
                  style={{ minWidth: 100 }}>
                  <Ionicons name="bookmark-outline" size={16} color="#A1A1AA" />
                  <Text className="text-sm font-bold text-zinc-700 dark:text-zinc-200 mt-1">
                    {entry.ticker}
                  </Text>
                  <Text className="text-[10px] text-zinc-400 dark:text-zinc-500">No data yet</Text>
                </PressableScale>
              );
            }

            return (
              <PressableScale
                onPress={() => setPickerOpen(true)}
                className="bg-white dark:bg-zinc-900 rounded-2xl border border-dashed border-zinc-300 dark:border-zinc-700 px-4 py-3 items-center justify-center"
                style={{ minWidth: 88 }}>
                <Ionicons name="add" size={20} color="#6366F1" />
                <Text className="text-xs font-semibold text-primary-600 dark:text-primary-400 mt-1">
                  Add
                </Text>
              </PressableScale>
            );
          }}
        />
      ) : (
        <Card className="gap-3 items-center py-4">
          <Ionicons name="bookmark-outline" size={28} color="#A1A1AA" />
          <Text className="text-sm font-semibold text-zinc-800 dark:text-zinc-200 text-center">
            {isAuthenticated ? 'Add tickers to your watchlist' : 'Sign in to track your watchlist'}
          </Text>
          <Text className="text-xs text-zinc-500 dark:text-zinc-400 text-center px-4">
            Get sentiment scores and alerts for the stocks you care about most.
          </Text>
          {isAuthenticated ? (
            <Button
              title="Browse stocks"
              variant="primary"
              size="sm"
              onPress={() => setPickerOpen(true)}
            />
          ) : (
            <Button title="Sign In" variant="primary" size="sm" onPress={onSignInPress} />
          )}
        </Card>
      )}

      <WatchlistPickerModal
        visible={pickerOpen}
        onClose={() => setPickerOpen(false)}
        available={available}
        watchlist={watchlist}
        onAdd={handleAdd}
        onRemove={handleRemove}
      />
    </View>
  );
};
