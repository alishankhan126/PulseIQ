import React, { useCallback, useEffect, useState } from 'react';
import { View, Text } from 'react-native';
import { FlashList } from '@shopify/flash-list';
import { PressableScale } from '@components/PressableScale';
import { MiniBarChart, SectionHeader, SoftCard } from '@components/charts';
import { MarketIndex } from '@/types/index';
import { marketService } from '@services/data';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { EXPAND_MS, EASE_OUT } from '@theme/animation';

const INDEX_CONTEXT: Record<string, string> = {
  SPX: 'Broad U.S. large-cap benchmark',
  COMP: 'Tech-heavy growth index',
  IXIC: 'Tech-heavy growth index',
  DJI: '30 blue-chip industrials',
  RUT: 'Small-cap market breadth',
};

const INDEX_ICON: Record<string, string> = {
  SPX: 'stats-chart-outline',
  COMP: 'hardware-chip-outline',
  IXIC: 'hardware-chip-outline',
  DJI: 'business-outline',
  RUT: 'layers-outline',
};

type MarketIndicesCarouselProps = {
  indices: MarketIndex[];
  onIndexPress?: (index: MarketIndex) => void;
};

const useSparklineValues = (indices: MarketIndex[]) => {
  const [sparklines, setSparklines] = useState<Record<string, number[]>>({});

  useEffect(() => {
    let cancelled = false;

    const load = async () => {
      const results = await Promise.all(
        indices.slice(0, 8).map(async idx => {
          try {
            const history = await marketService.getHistory(idx.symbol, '5d');
            return [idx.symbol, history.points.map(point => point.close)] as const;
          } catch {
            return [idx.symbol, [] as number[]] as const;
          }
        }),
      );

      if (!cancelled) {
        const next: Record<string, number[]> = {};
        for (const [symbol, values] of results) {
          next[symbol] = values;
        }
        setSparklines(next);
      }
    };

    if (indices.length > 0) {
      load();
    }

    return () => {
      cancelled = true;
    };
  }, [indices]);

  return sparklines;
};

export const MarketIndicesCarousel = ({ indices, onIndexPress }: MarketIndicesCarouselProps) => {
  const [expandedSymbol, setExpandedSymbol] = useState<string | null>(null);
  const sparklines = useSparklineValues(indices);

  const handleCardPress = useCallback(
    (idx: MarketIndex) => {
      if (onIndexPress) {
        onIndexPress(idx);
        return;
      }
      setExpandedSymbol(current => (current === idx.symbol ? null : idx.symbol));
    },
    [onIndexPress],
  );

  return (
    <View className="gap-2">
      <SectionHeader icon="stats-chart-outline" title="Market Indices" />
      {indices.length === 0 ? (
        <SoftCard compact accentPreset="neutral">
          <Text className="text-sm text-zinc-600 dark:text-zinc-300">
            Market overview is temporarily unavailable.
          </Text>
        </SoftCard>
      ) : (
        <FlashList
          horizontal
          data={indices}
          keyExtractor={item => item.symbol}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{ gap: 10 }}
          renderItem={({ item: idx }) => {
            const isPositive = idx.changePercent >= 0;
            const expanded = expandedSymbol === idx.symbol;
            return (
              <IndexCard
                idx={idx}
                isPositive={isPositive}
                expanded={expanded}
                sparkValues={sparklines[idx.symbol]}
                onPress={() => handleCardPress(idx)}
              />
            );
          }}
        />
      )}
    </View>
  );
};

const IndexCard = ({
  idx,
  isPositive,
  expanded,
  sparkValues,
  onPress,
}: {
  idx: MarketIndex;
  isPositive: boolean;
  expanded: boolean;
  sparkValues?: number[];
  onPress: () => void;
}) => {
  const rotation = useSharedValue(0);

  useEffect(() => {
    rotation.value = withTiming(expanded ? 180 : 0, { duration: EXPAND_MS, easing: EASE_OUT });
  }, [expanded, rotation]);

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <PressableScale onPress={onPress} style={{ width: 148 }}>
      <SoftCard compact accentPreset={isPositive ? 'bullish' : 'bearish'}>
        <View className="gap-2">
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-1.5 flex-1">
              <Ionicons
                name={INDEX_ICON[idx.symbol] ?? 'analytics-outline'}
                size={14}
                color="#6366F1"
              />
              <Text className="text-xs text-zinc-500 dark:text-zinc-400 flex-1" numberOfLines={1}>
                {idx.name}
              </Text>
            </View>
            <Animated.View style={chevronStyle}>
              <Ionicons name="chevron-forward" size={14} color="#A1A1AA" />
            </Animated.View>
          </View>
          <Text className="text-base font-bold text-zinc-900 dark:text-zinc-50">
            {idx.value.toLocaleString()}
          </Text>
          <View className="flex-row items-center justify-between">
            <View className="flex-row items-center gap-0.5">
              <Ionicons
                name={isPositive ? 'trending-up' : 'trending-down'}
                size={12}
                color={isPositive ? '#22C55E' : '#EF4444'}
              />
              <Text
                className={`text-xs font-semibold ${isPositive ? 'text-green-500' : 'text-red-500'}`}>
                {isPositive ? '+' : ''}
                {idx.changePercent.toFixed(2)}%
              </Text>
            </View>
            <MiniBarChart
              values={sparkValues && sparkValues.length > 0 ? sparkValues : undefined}
              changePercent={idx.changePercent}
              width={48}
              height={24}
            />
          </View>
          <Text className="text-[10px] text-zinc-400 dark:text-zinc-500">
            {expanded ? INDEX_CONTEXT[idx.symbol] ?? `${idx.symbol} market index` : 'Tap for details'}
          </Text>
        </View>
      </SoftCard>
    </PressableScale>
  );
};
