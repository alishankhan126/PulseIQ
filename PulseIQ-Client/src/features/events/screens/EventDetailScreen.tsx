import React, { useEffect, useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Button } from '@components/Button';
import { PressableScale } from '@components/PressableScale';
import { SkeletonEventDetail } from '@components/Skeleton/Skeleton';
import { EventDetailScreenProps, MainTabParamList } from '@navigation/types';
import { BottomTabNavigationProp } from '@react-navigation/bottom-tabs';
import { eventService } from '@services/data';
import { FinancialEvent } from '@/types/index';
import { useEventsStore } from '@features/events/store/useEventsStore';
import { useSentimentStore } from '@features/sentiment/store/useSentimentStore';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { shareContent } from '@utils/share';
import { addRecentEvent } from '@utils/recentViews';
import {
  EventHeroCard,
  EventStatusBanner,
  EventOverviewCard,
  KeyHighlightsCard,
  IPODetailCard,
  EarningsDetailCard,
  LeadershipDetailCard,
  SentimentPreviewCard,
  RelatedEventsSection,
} from '@features/events/components';

export const EventDetailScreen = ({ route, navigation }: EventDetailScreenProps) => {
  const tabBarPadding = useTabBarContentPadding();
  const events = useEventsStore(state => state.events);
  const isLoading = useEventsStore(state => state.isLoading);
  const loadEvents = useEventsStore(state => state.loadEvents);
  const getSentimentByTicker = useSentimentStore(state => state.getByTicker);
  const authUser = useAuthStore(state => state.user);
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const addToWatchlist = useAuthStore(state => state.addToWatchlist);
  const removeFromWatchlist = useAuthStore(state => state.removeFromWatchlist);
  const { eventId } = route.params;

  const listedEvent = events.find(e => e.id === eventId);
  const [detailEvent, setDetailEvent] = useState<FinancialEvent | null>(null);
  const [isFetchingDetail, setIsFetchingDetail] = useState(!listedEvent);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const event = listedEvent ?? detailEvent;
  const sentiment = getSentimentByTicker(event?.company.ticker ?? '');
  const ticker = event?.company.ticker ?? '';
  const isInWatchlist = authUser?.watchlist.includes(ticker) ?? false;

  const handleWatchlistToggle = async () => {
    if (!isAuthenticated) {
      const tabNav = navigation.getParent<BottomTabNavigationProp<MainTabParamList>>();
      const rootNav = tabNav?.getParent();
      if (rootNav) {
        (rootNav as any).navigate('Auth', { screen: 'Login' });
      }
      return;
    }
    try {
      if (isInWatchlist) {
        await removeFromWatchlist(ticker);
      } else {
        await addToWatchlist(ticker);
      }
    } catch (error) {
      Alert.alert('Watchlist', String(error ?? 'Could not update your watchlist. Please try again.'));
    }
  };

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  useEffect(() => {
    if (listedEvent) {
      setIsFetchingDetail(false);
      return;
    }

    let cancelled = false;
    setIsFetchingDetail(true);
    setFetchError(null);

    eventService
      .get(eventId)
      .then(response => {
        if (!cancelled) {
          setDetailEvent(response as FinancialEvent);
        }
      })
      .catch(error => {
        if (!cancelled) {
          setFetchError(error instanceof Error ? error.message : 'Could not load this event');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsFetchingDetail(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [eventId, listedEvent, retryCount]);

  useEffect(() => {
    if (event) {
      addRecentEvent(event.id);
    }
  }, [event]);

  const relatedEvents = event ? events.filter(e => event.relatedEventIds?.includes(e.id)) : [];

  if (!event && (isFetchingDetail || isLoading)) {
    return (
      <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
        <SkeletonEventDetail />
      </SafeAreaView>
    );
  }

  if (!event) {
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-zinc-50 dark:bg-zinc-950 gap-3">
        <Ionicons name="alert-circle-outline" size={48} color="#D4D4D8" />
        <Text className="text-sm text-zinc-500 dark:text-zinc-400 text-center px-8">
          {fetchError ?? 'Event not found'}
        </Text>
        <View className="flex-row gap-2">
          <Button title="Try Again" onPress={() => setRetryCount(count => count + 1)} />
          <Button title="Go Back" variant="ghost" onPress={() => navigation.goBack()} />
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
      <AppScrollList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, gap: 16, paddingBottom: tabBarPadding }}>
        <EventHeroCard event={event} />

        <View className="flex-row gap-3">
          <PressableScale
            onPress={handleWatchlistToggle}
            className={`flex-row items-center justify-center gap-2 py-3 rounded-xl border flex-1 ${
              isInWatchlist
                ? 'bg-primary-50 dark:bg-indigo-950 border-primary-200 dark:border-indigo-800'
                : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800'
            }`}>
            <Ionicons
              name={isInWatchlist ? 'bookmark' : 'bookmark-outline'}
              size={18}
              color={isInWatchlist ? '#6366F1' : '#A1A1AA'}
            />
            <Text
              className={`text-sm font-semibold ${
                isInWatchlist ? 'text-primary-600' : 'text-zinc-500 dark:text-zinc-400'
              }`}>
              {isInWatchlist ? 'Watchlisted' : 'Watchlist'}
            </Text>
          </PressableScale>
          <PressableScale
            onPress={() =>
              shareContent({
                type: 'event',
                title: event.title,
                eventId: event.id,
                companyName: event.company.name,
              })
            }
            className="flex-row items-center justify-center gap-2 py-3 rounded-xl border bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-800 px-4">
            <Ionicons name="share-outline" size={18} color="#A1A1AA" />
          </PressableScale>
        </View>

        <EventStatusBanner event={event} />
        <EventOverviewCard event={event} />

        <View className="flex-row flex-wrap gap-2">
          {event.tags.map((tag: string) => (
            <View
              key={tag}
              className="px-3 py-1 rounded-full bg-primary-50 dark:bg-indigo-950 border border-primary-100 dark:border-indigo-900">
              <Text className="text-xs font-medium text-primary-600">{tag}</Text>
            </View>
          ))}
        </View>

        {event.keyHighlights && event.keyHighlights.length > 0 && (
          <KeyHighlightsCard highlights={event.keyHighlights} />
        )}

        {event.marketImpact && !event.leadershipData && (
          <View className="flex-row items-center gap-2 bg-primary-50 dark:bg-indigo-950 rounded-xl p-3 border border-primary-100 dark:border-indigo-900">
            <Ionicons name="pulse-outline" size={18} color="#6366F1" />
            <Text className="text-sm font-semibold text-primary-600 flex-1">{event.marketImpact}</Text>
          </View>
        )}

        {event.ipoData && <IPODetailCard data={event.ipoData} status={event.status} />}
        {event.earningsData && (
          <EarningsDetailCard data={event.earningsData} analystConsensus={event.analystConsensus} />
        )}
        {event.leadershipData && (
          <LeadershipDetailCard data={event.leadershipData} marketImpact={event.marketImpact} />
        )}

        {sentiment && (
          <SentimentPreviewCard
            sentiment={sentiment}
            onViewFull={() => {
              const tabNav = navigation.getParent<BottomTabNavigationProp<MainTabParamList>>();
              tabNav?.navigate('SentimentTab', {
                screen: 'SentimentDetail',
                params: { ticker: event.company.ticker },
              });
            }}
          />
        )}

        <RelatedEventsSection
          events={relatedEvents}
          onEventPress={nextEventId => navigation.push('EventDetail', { eventId: nextEventId })}
        />
      </AppScrollList>
    </SafeAreaView>
  );
};
