import React from 'react';
import { View, ViewProps } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { GRADIENTS, GradientPreset } from '@theme/gradients';

type SoftCardProps = ViewProps & {
  children: React.ReactNode;
  className?: string;
  accentPreset?: GradientPreset;
  compact?: boolean;
};

export const SoftCard = ({
  children,
  className = '',
  accentPreset,
  compact = false,
  style,
  ...props
}: SoftCardProps) => {
  const stops = accentPreset ? GRADIENTS[accentPreset] : null;

  return (
    <View
      className={`bg-white dark:bg-zinc-900 rounded-3xl border border-zinc-100/90 dark:border-zinc-800 overflow-hidden ${className}`}
      style={style}
      {...props}>
      {stops && (
        <View style={{ height: 3 }}>
          <Svg width="100%" height={3}>
            <Defs>
              <LinearGradient id="accentGrad" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={stops[0]} />
                <Stop offset="1" stopColor={stops[1]} />
              </LinearGradient>
            </Defs>
            <Rect width="100%" height={3} fill="url(#accentGrad)" />
          </Svg>
        </View>
      )}
      <View className={compact ? 'p-3' : 'p-4'}>{children}</View>
    </View>
  );
};
