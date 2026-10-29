import React, { useEffect, useState } from 'react';
import { LayoutChangeEvent, View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { EXPAND_MS, EASE_OUT } from '@theme/animation';

type CollapsibleProps = {
  expanded: boolean;
  children: React.ReactNode;
  duration?: number;
};

export const Collapsible = ({ expanded, children, duration = EXPAND_MS }: CollapsibleProps) => {
  const [contentHeight, setContentHeight] = useState(0);
  const animatedHeight = useSharedValue(0);
  const animatedOpacity = useSharedValue(0);

  const onLayout = (e: LayoutChangeEvent) => {
    const h = e.nativeEvent.layout.height;
    if (h > 0) {
      setContentHeight(h);
    }
  };

  useEffect(() => {
    if (contentHeight === 0) return;
    animatedHeight.value = withTiming(expanded ? contentHeight : 0, {
      duration,
      easing: EASE_OUT,
    });
    animatedOpacity.value = withTiming(expanded ? 1 : 0, {
      duration,
      easing: EASE_OUT,
    });
  }, [expanded, contentHeight, duration, animatedHeight, animatedOpacity]);

  const containerStyle = useAnimatedStyle(() => ({
    height: animatedHeight.value,
    opacity: animatedOpacity.value,
    overflow: 'hidden' as const,
  }));

  return (
    <Animated.View style={containerStyle}>
      <View onLayout={onLayout}>{children}</View>
    </Animated.View>
  );
};
