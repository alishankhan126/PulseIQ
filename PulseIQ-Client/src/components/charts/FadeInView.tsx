import React, { useEffect } from 'react';
import { ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import { FADE_IN_MS, EASE_OUT } from '@theme/animation';

type FadeInViewProps = {
  children: React.ReactNode;
  delay?: number;
  style?: ViewStyle;
  className?: string;
};

export const FadeInView = ({ children, delay = 0, style, className }: FadeInViewProps) => {
  const opacity = useSharedValue(0);
  const translateY = useSharedValue(8);

  useEffect(() => {
    const d = delay;
    opacity.value = withDelay(d, withTiming(1, { duration: FADE_IN_MS, easing: EASE_OUT }));
    translateY.value = withDelay(d, withTiming(0, { duration: FADE_IN_MS, easing: EASE_OUT }));
  }, [delay, opacity, translateY]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[animatedStyle, style]} className={className}>
      {children}
    </Animated.View>
  );
};
