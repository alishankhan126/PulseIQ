import React, { useMemo, useState } from 'react';
import { View, Text, FlatList, TextInput, Modal, Pressable } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { PressableScale } from '@components/PressableScale';
import { Button } from '@components/Button';
import { SentimentData } from '@/types/index';
import { LEVEL_META } from '@features/sentiment/constants';

type WatchlistPickerModalProps = {
  visible: boolean;
  onClose: () => void;
  available: SentimentData[];
  watchlist: string[];
  onAdd: (ticker: string) => Promise<void> | void;
  onRemove: (ticker: string) => Promise<void> | void;
};

export const WatchlistPickerModal = ({
  visible,
  onClose,
  available,
  watchlist,
  onAdd,
  onRemove,
}: WatchlistPickerModalProps) => {
  const [query, setQuery] = useState('');
  const [busyTicker, setBusyTicker] = useState<string | null>(null);
  const selected = useMemo(
    () => new Set(watchlist.map(t => t.toUpperCase())),
    [watchlist],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toUpperCase();
    return available.filter(
      item =>
        !q ||
        item.ticker.toUpperCase().includes(q) ||
        item.company.toUpperCase().includes(q),
    );
  }, [available, query]);

  const handleToggle = async (ticker: string) => {
    if (busyTicker) return;
    setBusyTicker(ticker);
    try {
      if (selected.has(ticker.toUpperCase())) {
        await onRemove(ticker);
      } else {
        await onAdd(ticker);
      }
    } finally {
      setBusyTicker(null);
    }
  };

  return (
    <Modal visible={visible} animationType="slide" presentationStyle="pageSheet" onRequestClose={onClose}>
      <View className="flex-1 bg-zinc-50 dark:bg-zinc-950">
        <View className="px-5 pt-6 pb-3 border-b border-zinc-200 dark:border-zinc-800 gap-3">
          <View className="flex-row items-center justify-between">
            <Text className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Watchlist</Text>
            <PressableScale onPress={onClose} className="p-2 rounded-full bg-zinc-100 dark:bg-zinc-800">
              <Ionicons name="close" size={18} color="#71717A" />
            </PressableScale>
          </View>
          <View className="flex-row items-center gap-2 bg-white dark:bg-zinc-900 rounded-xl px-3 py-2 border border-zinc-200 dark:border-zinc-800">
            <Ionicons name="search" size={16} color="#A1A1AA" />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder="Search stocks or companies"
              placeholderTextColor="#A1A1AA"
              className="flex-1 text-sm text-zinc-900 dark:text-zinc-50"
              autoCapitalize="characters"
              autoCorrect={false}
            />
          </View>
        </View>

        <FlatList
          data={filtered}
          keyExtractor={item => item.ticker}
          contentContainerStyle={{ padding: 16, gap: 8 }}
          ListEmptyComponent={
            <View className="items-center py-10 gap-2">
              <Ionicons name="search-outline" size={32} color="#A1A1AA" />
              <Text className="text-sm text-zinc-500 dark:text-zinc-400">No matching stocks</Text>
            </View>
          }
          renderItem={({ item }) => {
            const active = selected.has(item.ticker.toUpperCase());
            const meta = LEVEL_META[item.level];
            const busy = busyTicker === item.ticker;
            return (
              <Pressable
                onPress={() => handleToggle(item.ticker)}
                disabled={busy}
                className={`flex-row items-center gap-3 p-3 rounded-xl border ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950 border-indigo-200 dark:border-indigo-800'
                    : 'bg-white dark:bg-zinc-900 border-zinc-100 dark:border-zinc-800'
                }`}>
                <View
                  className="w-10 h-10 rounded-full items-center justify-center"
                  style={{ backgroundColor: meta.bg }}>
                  <Text className="text-xs font-bold" style={{ color: meta.color }}>
                    {item.ticker.slice(0, 4)}
                  </Text>
                </View>
                <View className="flex-1">
                  <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">
                    {item.ticker}
                  </Text>
                  <Text className="text-xs text-zinc-500 dark:text-zinc-400" numberOfLines={1}>
                    {item.company} · {item.score}/100
                  </Text>
                </View>
                <Ionicons
                  name={active ? 'bookmark' : 'bookmark-outline'}
                  size={18}
                  color={active ? '#6366F1' : '#A1A1AA'}
                />
              </Pressable>
            );
          }}
        />

        <View className="px-5 pb-8 pt-2 border-t border-zinc-200 dark:border-zinc-800">
          <Button title="Done" variant="primary" onPress={onClose} />
        </View>
      </View>
    </Modal>
  );
};
