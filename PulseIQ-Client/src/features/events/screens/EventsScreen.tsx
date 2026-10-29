import React, { useState, useMemo, useEffect } from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text, FlatList, TextInput } from 'react-native';
import { PulseRefreshControl } from '@components/PulseRefreshControl/PulseRefreshControl';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { SkeletonCard } from '@components/Skeleton/Skeleton';
import { EmptyState } from '@components/EmptyState/EmptyState';
import { EventsScreenProps } from '@navigation/types';
import { useEventsStore } from '@features/events/store/useEventsStore';
import { EVENT_TYPE_ICON, STATUS_STYLE, SENTIMENT_BADGE } from '@features/events/constants';
import { FinancialEvent, EventType } from '@/types/index';
import { formatDate } from '@utils/formatters';

type Filter = 'all' | EventType;
type StatusFilter = 'all' | 'upcoming' | 'completed';

type FilterDef = { key: Filter; label: string; icon: string };
const FILTERS: FilterDef[] = [
  { key: 'all', label: 'All', icon: 'list-outline' },
  { key: 'ipo', label: 'IPO', icon: 'rocket-outline' },
  { key: 'earnings', label: 'Earnings', icon: 'bar-chart-outline' },
  { key: 'leadership', label: 'Leadership', icon: 'briefcase-outline' },
  { key: 'merger', label: 'M&A', icon: 'git-merge-outline' },
];

const EventCard = ({ event, onPress }: { event: FinancialEvent; onPress: () => void }) => {
  const sStyle = STATUS_STYLE[event.status];
  const sData = event.sentiment ? SENTIMENT_BADGE[event.sentiment] : null;

  return (
    <PressableScale onPress={onPress} >
      <Card className="mb-3">
        <View className="flex-row items-start justify-between mb-2.5">
          <View className="flex-row items-center gap-2.5 flex-1">
            <View className="w-10 h-10 rounded-xl items-center justify-center bg-primary-50 dark:bg-indigo-950">
              <Ionicons name={EVENT_TYPE_ICON[event.type] ?? 'calendar-outline'} size={20} color="#6366F1" />
            </View>
            <View className="flex-1">
              <Text className="text-sm font-bold text-zinc-900 dark:text-zinc-50" numberOfLines={1}>
                {event.company.ticker}
              </Text>
              <Text className="text-xs text-zinc-500 dark:text-zinc-400">{event.company.name}</Text>
            </View>
          </View>
          <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: sStyle.bg }}>
            <Text style={{ color: sStyle.text, fontSize: 11, fontWeight: '600', textTransform: 'capitalize' }}>
              {event.status}
            </Text>
          </View>
        </View>

        <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50 mb-1" numberOfLines={2}>
          {event.title}
        </Text>
        <Text className="text-xs text-zinc-500 dark:text-zinc-400 mb-3 leading-relaxed" numberOfLines={2}>
          {event.description}
        </Text>

        <View className="flex-row items-center justify-between">
          <View className="flex-row items-center gap-1">
            <Ionicons name="calendar-outline" size={11} color="#A1A1AA" />
            <Text className="text-xs text-zinc-500 dark:text-zinc-400">{formatDate(event.date)}</Text>
          </View>
          <View className="flex-row gap-2 items-center">
            {event.earningsData?.beat !== undefined && (
              <View
                className="px-2 py-0.5 rounded-full flex-row items-center gap-1"
                style={{ backgroundColor: event.earningsData.beat ? '#DCFCE7' : '#FEE2E2' }}>
                <Ionicons
                  name={event.earningsData.beat ? 'checkmark' : 'close'}
                  size={10}
                  color={event.earningsData.beat ? '#15803D' : '#DC2626'}
                />
                <Text style={{ color: event.earningsData.beat ? '#15803D' : '#DC2626', fontSize: 11, fontWeight: '600' }}>
                  {event.earningsData.beat ? 'Beat' : 'Miss'}
                </Text>
              </View>
            )}
            {sData && (
              <View className="px-2 py-0.5 rounded-full" style={{ backgroundColor: sData.bg }}>
                <Text style={{ color: sData.text, fontSize: 11, fontWeight: '500' }}>{sData.label}</Text>
              </View>
            )}
          </View>
        </View>
      </Card>
    </PressableScale>
  );
};

const parseFilterParam = (filterType?: string): Filter => {
  const valid: EventType[] = ['ipo', 'earnings', 'leadership', 'merger', 'acquisition', 'dividend'];
  if (filterType && valid.includes(filterType as EventType)) {
    return filterType as EventType;
  }
  return 'all';
};

const parseStatusParam = (status?: string): StatusFilter => {
  if (status === 'upcoming' || status === 'completed') return status;
  return 'all';
};

export const EventsScreen = ({ navigation, route }: EventsScreenProps) => {
  const tabBarPadding = useTabBarContentPadding();
  const events = useEventsStore(state => state.events);
  const loadEvents = useEventsStore(state => state.loadEvents);
  const refreshEvents = useEventsStore(state => state.refreshEvents);
  const isLoading = useEventsStore(state => state.isLoading);
  const error = useEventsStore(state => state.error);
  const [filter, setFilter] = useState<Filter>(() => parseFilterParam(route.params?.filterType));
  const [statusFilter, setStatusFilter] = useState<StatusFilter>(() =>
    parseStatusParam(route.params?.status),
  );
  const [search, setSearch] = useState('');

  useEffect(() => {
    if (route.params?.filterType !== undefined) {
      setFilter(parseFilterParam(route.params.filterType));
    }
    if (route.params?.status !== undefined) {
      setStatusFilter(parseStatusParam(route.params.status));
    }
  }, [route.params?.filterType, route.params?.status]);

  useEffect(() => {
    loadEvents();
  }, [loadEvents]);

  const filtered = useMemo(() => {
    let data = filter === 'all' ? events : events.filter(e => e.type === filter);
    if (statusFilter !== 'all') {
      data = data.filter(e => e.status === statusFilter);
    }
    if (search.trim()) {
      const q = search.toLowerCase();
      data = data.filter(
        e =>
          e.title.toLowerCase().includes(q) ||
          e.company.ticker.toLowerCase().includes(q) ||
          e.company.name.toLowerCase().includes(q),
      );
    }
    return data.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }, [events, filter, statusFilter, search]);

  const upcoming = filtered.filter(e => e.status === 'upcoming');
  const completed = filtered.filter(e => e.status === 'completed');
  const showInitialLoading = isLoading && events.length === 0 && !error;

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950">
      <View className="px-5 pt-4 pb-2">
        <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Financial Events</Text>
        <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">
          {events.length} tracked events · Live Nasdaq listings + sample events
        </Text>
      </View>

      <View className="px-5 mt-2 mb-3">
        <View className="flex-row items-center bg-white dark:bg-zinc-900 rounded-xl border border-zinc-200 dark:border-zinc-700 px-3 h-11 gap-2">
          <Ionicons name="search-outline" size={16} color="#A1A1AA" />
          <TextInput
            className="flex-1 text-sm text-zinc-900 dark:text-zinc-50"
            placeholder="Search by ticker or company..."
            placeholderTextColor="#A1A1AA"
            value={search}
            onChangeText={setSearch}
            autoCapitalize="none"
          />
          {search.length > 0 && (
            <PressableScale onPress={() => setSearch('')}>
              <Ionicons name="close-circle" size={16} color="#A1A1AA" />
            </PressableScale>
          )}
        </View>
      </View>

      <View className="pl-5 mb-3 gap-2">
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={FILTERS}
          keyExtractor={item => item.key}
          contentContainerStyle={{ gap: 8, paddingRight: 20 }}
          renderItem={({ item }) => {
            const active = filter === item.key;
            return (
              <PressableScale
                onPress={() => setFilter(item.key)}
                className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                  active
                    ? 'bg-primary-500 border-primary-500'
                    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700'
                }`}>
                <Ionicons name={item.icon} size={12} color={active ? '#fff' : '#71717A'} />
                <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-zinc-500 dark:text-zinc-400'}`}>
                  {item.label}
                </Text>
              </PressableScale>
            );
          }}
        />
        <FlatList
          horizontal
          showsHorizontalScrollIndicator={false}
          data={[
            { key: 'all' as StatusFilter, label: 'Any status', icon: 'options-outline' },
            { key: 'upcoming' as StatusFilter, label: 'Upcoming', icon: 'time-outline' },
            { key: 'completed' as StatusFilter, label: 'Completed', icon: 'checkmark-done-outline' },
          ]}
          keyExtractor={item => `status-${item.key}`}
          contentContainerStyle={{ gap: 8, paddingRight: 20 }}
          renderItem={({ item }) => {
            const active = statusFilter === item.key;
            return (
              <PressableScale
                onPress={() => setStatusFilter(item.key)}
                className={`flex-row items-center gap-1.5 px-3 py-1.5 rounded-full border ${
                  active
                    ? 'bg-zinc-900 border-zinc-900 dark:bg-zinc-100 dark:border-zinc-100'
                    : 'bg-white dark:bg-zinc-900 border-zinc-200 dark:border-zinc-700'
                }`}>
                <Ionicons name={item.icon} size={12} color={active ? '#fff' : '#71717A'} />
                <Text className={`text-xs font-semibold ${active ? 'text-white dark:text-zinc-900' : 'text-zinc-500 dark:text-zinc-400'}`}>
                  {item.label}
                </Text>
              </PressableScale>
            );
          }}
        />
      </View>

      <FlatList
        data={[...upcoming, ...completed]}
        keyExtractor={item => item.id}
        showsVerticalScrollIndicator={false}
        refreshControl={<PulseRefreshControl refreshing={isLoading} onRefresh={refreshEvents} />}
        contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: tabBarPadding }}
        ListHeaderComponent={
          upcoming.length > 0 ? (
            <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase mb-2">
              Upcoming ({upcoming.length})
            </Text>
          ) : null
        }
        renderItem={({ item, index }) => (
          <>
            {index === upcoming.length && completed.length > 0 && (
              <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase mb-2 mt-2">
                Completed ({completed.length})
              </Text>
            )}
            <EventCard
              event={item}
              onPress={() => navigation.navigate('EventDetail', { eventId: item.id })}
            />
          </>
        )}
        ListEmptyComponent={
          showInitialLoading ? (
            <View className="gap-3">
              {[1, 2, 3, 4].map(i => <SkeletonCard key={i} />)}
            </View>
          ) : error ? (
            <EmptyState
              icon="cloud-offline-outline"
              title="Unable to load events"
              subtitle={error}
              actionLabel="Retry"
              onAction={refreshEvents}
            />
          ) : search.trim() ? (
            <EmptyState
              icon="search-outline"
              title="No results found"
              subtitle={`No events match "${search}". Try a different ticker or company name.`}
            />
          ) : (
            <EmptyState
              icon="calendar-outline"
              title="No events yet"
              subtitle="Financial events will appear here once data is available."
            />
          )
        }
      />
    </SafeAreaView>
  );
};
