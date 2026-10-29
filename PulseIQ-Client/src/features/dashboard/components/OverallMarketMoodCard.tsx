import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { FadeInView, GradientProgressBar, GradientRing, SoftCard } from '@components/charts';
import { LEVEL_META, getLevelFromScore } from '@features/sentiment/constants';
import { gradientForLevel } from '@theme/gradients';

type OverallMarketMoodCardProps = {
  score: number | null;
  totalHeadlines: number;
  companyCount: number;
  onPress: () => void;
};

const UNAVAILABLE_META = {
  color: '#A1A1AA',
  label: 'Awaiting live data',
  icon: 'cloud-offline-outline',
} as const;

export const OverallMarketMoodCard = ({
  score,
  totalHeadlines,
  companyCount,
  onPress,
}: OverallMarketMoodCardProps) => {
  const hasScore = score !== null;
  const level = hasScore ? getLevelFromScore(score) : null;
  const meta = level ? LEVEL_META[level] : UNAVAILABLE_META;
  const barColors = level ? gradientForLevel(level) : (['#D4D4D8', '#A1A1AA'] as [string, string]);

  return (
    <FadeInView delay={120}>
      <PressableScale onPress={onPress}>
        <SoftCard accentPreset="indigoSoft">
          <View className="gap-3">
            <View className="flex-row items-center justify-between">
              <View className="flex-1">
                <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
                  Overall Market Mood
                </Text>
                <View className="flex-row items-center gap-2 mt-1">
                  <Ionicons name={meta.icon} size={18} color={meta.color} />
                  <Text className="text-lg font-bold text-zinc-900 dark:text-zinc-50">{meta.label}</Text>
                </View>
              </View>
              {hasScore ? (
                <GradientRing score={score} size={48} />
              ) : (
                <View
                  style={{
                    width: 48,
                    height: 48,
                    borderRadius: 24,
                    borderWidth: 3,
                    borderColor: '#D4D4D8',
                    backgroundColor: '#F4F4F5',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}>
                  <Text style={{ fontSize: 14, fontWeight: '800', color: '#A1A1AA' }}>—</Text>
                </View>
              )}
            </View>
            {hasScore ? (
              <GradientProgressBar progress={score} colors={barColors} height={8} />
            ) : (
              <View className="rounded-full bg-zinc-100 dark:bg-zinc-800" style={{ height: 8 }} />
            )}
            <View className="flex-row items-center justify-between">
              <View className="flex-row items-center gap-3">
                <View className="flex-row items-center gap-1">
                  <Ionicons name="newspaper-outline" size={12} color="#A1A1AA" />
                  <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                    {totalHeadlines.toLocaleString()} headlines
                  </Text>
                </View>
                <View className="flex-row items-center gap-1">
                  <Ionicons name="stats-chart-outline" size={12} color="#A1A1AA" />
                  <Text className="text-xs text-zinc-500 dark:text-zinc-400">
                    {companyCount} companies
                  </Text>
                </View>
              </View>
              <View className="flex-row items-center gap-0.5">
                <Text className="text-xs font-semibold text-primary-600">Full analysis</Text>
                <Ionicons name="chevron-forward" size={12} color="#6366F1" />
              </View>
            </View>
          </View>
        </SoftCard>
      </PressableScale>
    </FadeInView>
  );
};
