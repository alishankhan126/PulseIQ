import React from 'react';
import { View, Text } from 'react-native';
import { LEVEL_META, getLevelFromScore } from '@features/sentiment/constants';

type ScoreGaugeProps = {
  score: number;
  size?: 'sm' | 'md' | 'lg';
  showLabel?: boolean;
};

export const ScoreGauge = ({ score, size = 'md', showLabel }: ScoreGaugeProps) => {
  const level = getLevelFromScore(score);
  const meta = LEVEL_META[level];
  const dim = size === 'lg' ? 96 : size === 'md' ? 64 : 48;
  const fontSize = size === 'lg' ? 32 : size === 'md' ? 18 : 14;
  const borderWidth = size === 'lg' ? 3 : 2.5;
  const shouldShowLabel = showLabel ?? size !== 'sm';

  return (
    <View className="items-center">
      <View
        style={{
          width: dim,
          height: dim,
          borderRadius: dim / 2,
          backgroundColor: meta.bg,
          borderWidth,
          borderColor: meta.color,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Text style={{ fontSize, fontWeight: '800', color: meta.color }}>{score}</Text>
      </View>
      {shouldShowLabel && (
        <Text className="text-xs mt-1 font-medium" style={{ color: meta.color }}>
          {meta.label}
        </Text>
      )}
    </View>
  );
};
