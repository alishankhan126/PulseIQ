import React, { useEffect } from 'react';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AI_STEP_TRANSITION_MS, EASE_OUT } from '@theme/animation';

type ProcessingConnectorProps = {
  filled: boolean;
  active: boolean;
};

const CONNECTOR_HEIGHT = 24;

export const ProcessingConnector = ({ filled, active }: ProcessingConnectorProps) => {
  const height = useSharedValue(0);
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    if (filled) {
      height.value = withTiming(CONNECTOR_HEIGHT, { duration: AI_STEP_TRANSITION_MS, easing: EASE_OUT });
      opacity.value = withTiming(1, { duration: AI_STEP_TRANSITION_MS, easing: EASE_OUT });
    } else if (active) {
      height.value = withTiming(CONNECTOR_HEIGHT * 0.5, { duration: AI_STEP_TRANSITION_MS, easing: EASE_OUT });
      opacity.value = withTiming(0.7, { duration: AI_STEP_TRANSITION_MS, easing: EASE_OUT });
    } else {
      height.value = withTiming(0, { duration: AI_STEP_TRANSITION_MS, easing: EASE_OUT });
      opacity.value = withTiming(0.3, { duration: AI_STEP_TRANSITION_MS, easing: EASE_OUT });
    }
  }, [filled, active, height, opacity]);

  const style = useAnimatedStyle(() => ({
    height: height.value,
    opacity: opacity.value,
    backgroundColor: filled ? '#22C55E' : active ? '#818CF8' : '#E4E4E7',
  }));

  return <Animated.View style={[style, { width: 2, borderRadius: 1, marginVertical: 4 }]} />;
};
