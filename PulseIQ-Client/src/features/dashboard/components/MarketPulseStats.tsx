import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { PressableScale } from '@components/PressableScale';
import { SoftCard } from '@components/charts';
import { DashboardPulseStats } from '@features/dashboard/data/dashboardSelectors';
import { GradientPreset } from '@theme/gradients';

export type PulseStatKey = 'upcoming' | 'mood' | 'sentiment';

type MarketPulseStatsProps = {
  stats: DashboardPulseStats;
  onPress?: (key: PulseStatKey) => void;
};

const StatTile = ({
  label,
  value,
  sub,
  accent,
  icon,
  accentPreset,
  onPress,
}: {
  label: string;
  value: string;
  sub?: string;
  accent?: string;
  icon: string;
  accentPreset: GradientPreset;
  onPress?: () => void;
}) => (
  <PressableScale onPress={onPress} style={{ flex: 1 }} disabled={!onPress}>
    <SoftCard compact accentPreset={accentPreset}>
      <View className="flex-row items-center gap-1.5 mb-1">
        <Ionicons name={icon} size={14} color="#6366F1" />
        <Text className="text-xs text-zinc-500 dark:text-zinc-400" numberOfLines={1}>
          {label}
        </Text>
      </View>
      <Text
        className={`text-lg font-bold ${accent ? '' : 'text-zinc-900 dark:text-zinc-50'}`}
        style={accent ? { color: accent } : undefined}>
        {value}
      </Text>
      {sub && <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{sub}</Text>}
    </SoftCard>
  </PressableScale>
);

export const MarketPulseStats = ({ stats, onPress }: MarketPulseStatsProps) => (
  <View className="flex-row gap-2">
    <StatTile
      label="Upcoming"
      value={String(stats.upcomingCount)}
      sub="events tracked"
      icon="calendar-outline"
      accentPreset="primary"
      onPress={() => onPress?.('upcoming')}
    />
    <StatTile
      label="Market Mood"
      value={stats.marketMoodScore !== null ? `${stats.marketMoodScore}` : '—'}
      sub={stats.marketMoodScore !== null ? '/ 100 score' : 'awaiting data'}
      accent={stats.marketMoodScore !== null ? '#6366F1' : undefined}
      icon="pulse-outline"
      accentPreset="indigoSoft"
      onPress={() => onPress?.('mood')}
    />
    <StatTile
      label="Bullish"
      value={String(stats.bullishCount)}
      sub={`${stats.bearishCount} bearish`}
      accent="#22C55E"
      icon="trending-up-outline"
      accentPreset="bullish"
      onPress={() => onPress?.('sentiment')}
    />
  </View>
);
