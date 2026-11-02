import React, { useState, useCallback, useEffect, useMemo } from 'react';
import { View, Text } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { PulseRefreshControl } from '@components/PulseRefreshControl/PulseRefreshControl';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNetInfo } from '@react-native-community/netinfo';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { DashboardScreenProps, MainTabParamList } from '@navigation/types';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { useEventsStore } from '@features/events/store/useEventsStore';
import { useSentimentStore } from '@features/sentiment/store/useSentimentStore';
import { useMarketIndicesStore } from '@features/market/store/useMarketIndicesStore';
import { maybeNotifyTodayEarnings } from '@services/notifications';
import { getDashboardPulseStats, getWatchlistSentiment, getTopSentiments, getTrendingHeadlines } from '@features/dashboard/data/dashboardSelectors';
import {
  DashboardHeader,
  DashboardSearchBar,
  QuickActionsRow,
  QuickActionKey,
  MarketPulseStats,
  PulseStatKey,
  OverallMarketMoodCard,
  MarketIndicesCarousel,
  WatchlistSection,
  WatchlistPerformanceCard,
  SentimentSnapshotCard,
  TrendingHeadlinesCard,
  EventRow,
} from '@features/dashboard/components';
import { FadeInView, SectionHeader } from '@components/charts';
import {
  Skeleton,
  SkeletonDashboardHeader,
  SkeletonMarketCard,
  SkeletonCard,
} from '@components/Skeleton/Skeleton';

type DashboardListItem = { key: string; node: React.ReactNode };

export const DashboardScreen = ({ navigation }: DashboardScreenProps) => {
  const tabBarPadding = useTabBarContentPadding();
  const user = useAuthStore(state => state.user);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const events = useEventsStore(state => state.events);
  const sentiment = useSentimentStore(state => state.sentiment);
  const sentimentError = useSentimentStore(state => state.error);
  const loadEvents = useEventsStore(state => state.loadEvents);
  const loadSentiment = useSentimentStore(state => state.loadSentiment);
  const refreshEvents = useEventsStore(state => state.refreshEvents);
  const refreshSentiment = useSentimentStore(state => state.refreshSentiment);
  const marketIndices = useMarketIndicesStore(state => state.marketIndices);
  const marketError = useMarketIndicesStore(state => state.error);
  const marketLoading = useMarketIndicesStore(state => state.isLoading);
  const loadMarketIndices = useMarketIndicesStore(state => state.loadMarketIndices);
  const refreshMarketIndices = useMarketIndicesStore(state => state.refreshMarketIndices);
  const eventsLoading = useEventsStore(state => state.isLoading);
  const sentimentLoading = useSentimentStore(state => state.isLoading);
  const [refreshing, setRefreshing] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const showDashboardSkeleton = eventsLoading && events.length === 0 && sentimentLoading && sentiment.length === 0 && marketLoading;
  const netInfo = useNetInfo();

  useEffect(() => {
    loadEvents();
    loadSentiment();
    loadMarketIndices();
  }, [loadEvents, loadSentiment, loadMarketIndices]);

  // Real local notification: at most one per day when a watchlist ticker has
  // an earnings event dated today (respects local + account alert settings).
  const alertPreferences = useAuthStore(state => state.user?.alertPreferences);
  useEffect(() => {
    if (events.length === 0) return;
    void maybeNotifyTodayEarnings(events, user?.watchlist ?? [], alertPreferences);
  }, [events, user?.watchlist, alertPreferences]);

  const stats = getDashboardPulseStats(events, sentiment);
  const upcoming = events.filter(event => event.status === 'upcoming').slice(0, 3);
  const recent = events.filter(event => event.status === 'completed').slice(0, 4);
  const topSentiments = getTopSentiments(sentiment, 4);
  const watchlistItems = getWatchlistSentiment(user?.watchlist ?? [], sentiment);

  const tabNav = navigation.getParent<BottomTabNavigationProp<MainTabParamList>>();

  const navigateToSentimentDetail = useCallback(
    (ticker: string) => {
      tabNav?.navigate('SentimentTab', {
        screen: 'SentimentDetail',
        params: { ticker },
      });
    },
    [tabNav],
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await Promise.all([refreshEvents(), refreshSentiment(), refreshMarketIndices()]);
    setRefreshKey(k => k + 1);
    setRefreshing(false);
  }, [refreshEvents, refreshSentiment, refreshMarketIndices]);

  const handleQuickAction = useCallback(
    (key: QuickActionKey) => {
      if (key === 'sentiment') {
        tabNav?.navigate('SentimentTab', { screen: 'Sentiment' });
        return;
      }
      const filterType = key === 'all' ? undefined : key;
      tabNav?.navigate('EventsTab', {
        screen: 'Events',
        params: filterType ? { filterType } : undefined,
      });
    },
    [tabNav],
  );

  const handlePulseStatPress = useCallback(
    (key: PulseStatKey) => {
      if (key === 'upcoming') {
        tabNav?.navigate('EventsTab', {
          screen: 'Events',
          params: { status: 'upcoming' },
        });
        return;
      }
      if (key === 'sentiment') {
        tabNav?.navigate('SentimentTab', {
          screen: 'Sentiment',
          params: { filter: 'bullish' },
        });
        return;
      }
      tabNav?.navigate('SentimentTab', {
        screen: 'Sentiment',
        params: { filter: 'all' },
      });
    },
    [tabNav],
  );

  const skeletonItems = useMemo<DashboardListItem[]>(
    () => [
      { key: 's-header', node: <SkeletonDashboardHeader /> },
      { key: 's-search', node: <Skeleton width="100%" height={44} borderRadius={12} /> },
      {
        key: 's-chips',
        node: (
          <View className="flex-row gap-2">
            {[1, 2, 3, 4].map(i => (
              <Skeleton key={i} flex={1} height={36} borderRadius={999} />
            ))}
          </View>
        ),
      },
      {
        key: 's-stats',
        node: (
          <View className="flex-row gap-3">
            {[1, 2, 3].map(i => (
              <Skeleton key={i} flex={1} height={72} borderRadius={12} />
            ))}
          </View>
        ),
      },
      { key: 's-mood', node: <Skeleton width="100%" height={120} borderRadius={16} /> },
      {
        key: 's-market',
        node: (
          <View className="flex-row gap-3">
            {[1, 2, 3].map(i => (
              <SkeletonMarketCard key={i} />
            ))}
          </View>
        ),
      },
      {
        key: 's-cards',
        node: (
          <View className="gap-3">
            {[1, 2].map(i => (
              <SkeletonCard key={i} />
            ))}
          </View>
        ),
      },
    ],
    [],
  );

  const sections = useMemo<DashboardListItem[]>(() => {
    const items: DashboardListItem[] = [];

    if (netInfo.isConnected === false) {
      items.push({
        key: `offline-${refreshKey}`,
        node: (
          <View className="bg-yellow-50 dark:bg-yellow-900 rounded-xl px-4 py-3">
            <Text className="text-sm font-medium text-yellow-800 dark:text-yellow-100">
              Offline mode active — showing cached data where available.
            </Text>
          </View>
        ),
      });
    }
    if (marketError) {
      items.push({
        key: `market-error-${refreshKey}`,
        node: (
          <View className="bg-red-50 dark:bg-red-950 rounded-xl px-4 py-3">
            <Text className="text-sm font-medium text-red-700 dark:text-red-200">{marketError}</Text>
          </View>
        ),
      });
    }
    if (sentimentError) {
      items.push({
        key: `sentiment-error-${refreshKey}`,
        node: (
          <View className="bg-red-50 dark:bg-red-950 rounded-xl px-4 py-3">
            <Text className="text-sm font-medium text-red-700 dark:text-red-200">
              {sentimentError}
            </Text>
          </View>
        ),
      });
    }
    if (marketLoading && marketIndices.length === 0) {
      items.push({
        key: `market-loading-${refreshKey}`,
        node: (
          <View className="bg-zinc-100 dark:bg-zinc-900 rounded-xl px-4 py-3">
            <Text className="text-sm font-medium text-zinc-700 dark:text-zinc-200">
              Loading market overview…
            </Text>
          </View>
        ),
      });
    }

    items.push({
      key: `header-${refreshKey}`,
      node: (
        <FadeInView delay={0}>
          <DashboardHeader
            userName={user?.name.split(' ')[0]}
            onNotificationsPress={
              isAuthenticated
                ? () => tabNav?.navigate('ProfileTab', { screen: 'Profile' })
                : undefined
            }
          />
        </FadeInView>
      ),
    });
    items.push({
      key: `search-${refreshKey}`,
      node: (
        <FadeInView delay={60}>
          <DashboardSearchBar onPress={() => tabNav?.navigate('EventsTab', { screen: 'Events' })} />
        </FadeInView>
      ),
    });
    items.push({
      key: `actions-${refreshKey}`,
      node: (
        <FadeInView delay={120}>
          <QuickActionsRow onAction={handleQuickAction} />
        </FadeInView>
      ),
    });
    items.push({
      key: `stats-${refreshKey}`,
      node: (
        <FadeInView delay={180}>
          <MarketPulseStats stats={stats} onPress={handlePulseStatPress} />
        </FadeInView>
      ),
    });
    items.push({
      key: `mood-${refreshKey}`,
      node: (
        <OverallMarketMoodCard
          score={stats.marketMoodScore}
          totalHeadlines={stats.totalHeadlines}
          companyCount={sentiment.length}
          onPress={() => tabNav?.navigate('SentimentTab', { screen: 'Sentiment' })}
        />
      ),
    });
    items.push({
      key: `indices-${refreshKey}`,
      node: (
        <FadeInView delay={240}>
          <MarketIndicesCarousel
            indices={marketIndices}
            onIndexPress={idx =>
              navigation.navigate('MarketDetail', { symbol: idx.symbol, name: idx.name })
            }
          />
        </FadeInView>
      ),
    });
    items.push({
      key: `watchlist-${refreshKey}`,
      node: (
        <FadeInView delay={300}>
          <WatchlistSection
            items={watchlistItems}
            available={sentiment}
            isAuthenticated={isAuthenticated}
            onTickerPress={navigateToSentimentDetail}
            onSignInPress={() => navigation.navigate('Auth', { screen: 'Login' })}
          />
        </FadeInView>
      ),
    });
    if (isAuthenticated && watchlistItems.length > 1) {
      items.push({
        key: `watchlist-perf-${refreshKey}`,
        node: (
          <FadeInView delay={330}>
            <WatchlistPerformanceCard items={watchlistItems} />
          </FadeInView>
        ),
      });
    }
    items.push({
      key: `upcoming-${refreshKey}`,
      node: (
        <FadeInView delay={360}>
          <View className="gap-3">
            <SectionHeader
              icon="calendar-outline"
              title="Upcoming Events"
              actionLabel="See all"
              onActionPress={() => tabNav?.navigate('EventsTab', { screen: 'Events' })}
            />
            {upcoming.map(event => (
              <EventRow
                key={event.id}
                event={event}
                onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
              />
            ))}
          </View>
        </FadeInView>
      ),
    });
    items.push({
      key: `sentiment-${refreshKey}`,
      node: (
        <FadeInView delay={420}>
          <View className="gap-3">
            <SectionHeader
              icon="pulse-outline"
              title="Sentiment Snapshot"
              actionLabel="Full analysis"
              onActionPress={() => tabNav?.navigate('SentimentTab', { screen: 'Sentiment' })}
            />
            <View className="flex-row flex-wrap gap-2">
              {topSentiments.map((s, i) => (
                <SentimentSnapshotCard
                  key={`${s.ticker}-${refreshKey}`}
                  data={s}
                  onPress={() => navigateToSentimentDetail(s.ticker)}
                  staggerIndex={i}
                />
              ))}
            </View>
          </View>
        </FadeInView>
      ),
    });
    items.push({
      key: `trending-${refreshKey}`,
      node: (
        <FadeInView delay={480}>
          <TrendingHeadlinesCard
            headlines={getTrendingHeadlines(sentiment)}
            onHeadlinePress={navigateToSentimentDetail}
          />
        </FadeInView>
      ),
    });
    items.push({
      key: `recent-${refreshKey}`,
      node: (
        <FadeInView delay={540}>
          <View className="gap-3">
            <SectionHeader icon="time-outline" title="Recent Events" />
            {recent.map(event => (
              <EventRow
                key={event.id}
                event={event}
                onPress={() => navigation.navigate('EventDetail', { eventId: event.id })}
              />
            ))}
          </View>
        </FadeInView>
      ),
    });

    return items;
  }, [
    netInfo.isConnected,
    marketError,
    sentimentError,
    marketLoading,
    marketIndices,
    refreshKey,
    user,
    isAuthenticated,
    stats,
    sentiment,
    watchlistItems,
    upcoming,
    topSentiments,
    recent,
    tabNav,
    navigation,
    navigateToSentimentDetail,
    handleQuickAction,
    handlePulseStatPress,
  ]);

  if (showDashboardSkeleton) {
    return (
      <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
        <FlashList
          data={skeletonItems}
          keyExtractor={item => item.key}
          renderItem={({ item }) => <View>{item.node}</View>}
          contentContainerStyle={{ paddingHorizontal: 20, paddingTop: 16, gap: 20 }}
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
      <FlashList
        data={sections}
        keyExtractor={item => item.key}
        renderItem={({ item }) => <View>{item.node}</View>}
        showsVerticalScrollIndicator={false}
        refreshControl={<PulseRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: tabBarPadding,
          gap: 20,
        }}
      />
    </SafeAreaView>
  );
};
