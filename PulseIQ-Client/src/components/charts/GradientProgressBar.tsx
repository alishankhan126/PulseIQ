import React, { useEffect } from 'react';
import { View, ViewStyle } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { BAR_FILL_MS, EASE_OUT } from '@theme/animation';
import { GRADIENTS, GradientPreset } from '@theme/gradients';

type GradientProgressBarProps = {
  progress: number;
  colors?: [string, string];
  preset?: GradientPreset;
  height?: number;
  animated?: boolean;
  style?: ViewStyle;
};

const AnimatedView = Animated.createAnimatedComponent(View);

export const GradientProgressBar = ({
  progress,
  colors,
  preset = 'primary',
  height = 8,
  animated = true,
  style,
}: GradientProgressBarProps) => {
  const stops = colors ?? GRADIENTS[preset];
  const clamped = Math.min(100, Math.max(0, progress));
  const widthPercent = useSharedValue(animated ? 0 : clamped);

  useEffect(() => {
    widthPercent.value = withTiming(clamped, { duration: BAR_FILL_MS, easing: EASE_OUT });
  }, [clamped, widthPercent, animated]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${widthPercent.value}%`,
    height,
  }));

  return (
    <View
      className="rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800"
      style={[{ height }, style]}>
      <AnimatedView style={fillStyle}>
        <Svg width="100%" height={height}>
          <Defs>
            <LinearGradient id="barGrad" x1="0" y1="0" x2="1" y2="0">
              <Stop offset="0" stopColor={stops[0]} />
              <Stop offset="1" stopColor={stops[1]} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height={height} fill="url(#barGrad)" rx={height / 2} />
        </Svg>
      </AnimatedView>
    </View>
  );
};
