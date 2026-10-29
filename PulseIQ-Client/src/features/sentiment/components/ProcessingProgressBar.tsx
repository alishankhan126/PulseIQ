import React, { useEffect, useState } from 'react';
import { View, LayoutChangeEvent } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AI_PROGRESS_MS, EASE_OUT } from '@theme/animation';
import { GRADIENTS } from '@theme/gradients';

type ProcessingProgressBarProps = {
  progress: number;
  height?: number;
};

export const ProcessingProgressBar = ({ progress, height = 6 }: ProcessingProgressBarProps) => {
  const [trackWidth, setTrackWidth] = useState(0);
  const fillWidth = useSharedValue(0);
  const stops = GRADIENTS.primary;
  const clamped = Math.min(100, Math.max(0, progress)) / 100;

  useEffect(() => {
    if (trackWidth > 0) {
      fillWidth.value = withTiming(trackWidth * clamped, {
        duration: AI_PROGRESS_MS,
        easing: EASE_OUT,
      });
    }
  }, [clamped, trackWidth, fillWidth]);

  const fillStyle = useAnimatedStyle(() => ({
    width: fillWidth.value,
    height,
  }));

  const onLayout = (e: LayoutChangeEvent) => {
    setTrackWidth(e.nativeEvent.layout.width);
  };

  return (
    <View
      className="rounded-full overflow-hidden bg-zinc-100 dark:bg-zinc-800"
      style={{ height }}
      onLayout={onLayout}>
      {trackWidth > 0 && (
        <Animated.View style={[fillStyle, { overflow: 'hidden', borderRadius: height / 2 }]}>
          <Svg width={trackWidth} height={height}>
            <Defs>
              <LinearGradient id="processingBarGrad" x1="0" y1="0" x2="1" y2="0">
                <Stop offset="0" stopColor={stops[0]} />
                <Stop offset="1" stopColor={stops[1]} />
              </LinearGradient>
            </Defs>
            <Rect width={trackWidth} height={height} fill="url(#processingBarGrad)" rx={height / 2} />
          </Svg>
        </Animated.View>
      )}
    </View>
  );
};
