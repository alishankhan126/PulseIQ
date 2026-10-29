import React from 'react';
import { Pressable, PressableProps, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { PRESS_IN_MS, PRESS_OUT_MS, PRESS_SCALE, EASE_OUT } from '@theme/animation';
import { lightHaptic } from '@utils/haptics';

type PressableScaleProps = PressableProps & {
  children: React.ReactNode;
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  className?: string;
};

const AnimatedPressable = Animated.createAnimatedComponent(Pressable);

export const PressableScale = ({
  children,
  scaleTo = PRESS_SCALE,
  disabled,
  onPressIn,
  onPressOut,
  onPress,
  style,
  className,
  ...props
}: PressableScaleProps) => {
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const animateTo = (value: number, duration: number) => {
    scale.value = withTiming(value, { duration, easing: EASE_OUT });
  };

  const handlePressIn: PressableProps['onPressIn'] = e => {
    if (!disabled) {
      animateTo(scaleTo, PRESS_IN_MS);
      lightHaptic();
    }
    onPressIn?.(e);
  };

  const handlePressOut: PressableProps['onPressOut'] = e => {
    if (!disabled) {
      animateTo(1, PRESS_OUT_MS);
    }
    onPressOut?.(e);
  };

  const handlePress: PressableProps['onPress'] = e => {
    onPress?.(e);
  };

  return (
    <AnimatedPressable
      disabled={disabled}
      onPressIn={handlePressIn}
      onPressOut={handlePressOut}
      onPress={handlePress}
      style={[animatedStyle, style]}
      className={className}
      {...props}>
      {children}
    </AnimatedPressable>
  );
};
