import React, { useEffect } from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import {
  AI_ORBIT_MS,
  AI_STEP_ENTER_MS,
  EASE_OUT,
  LIVE_PULSE_MS,
} from '@theme/animation';

type ProcessingHeroProps = {
  ticker: string;
  company?: string;
};

const ORBIT_RADIUS = 22;
const ORBIT_DOTS = [
  { angle: 0, size: 5 },
  { angle: 120, size: 4 },
  { angle: 240, size: 5 },
];

export const ProcessingHero = ({ ticker, company }: ProcessingHeroProps) => {
  const sparkOpacity = useSharedValue(1);
  const orbitRotation = useSharedValue(0);
  const heroOpacity = useSharedValue(0);
  const heroTranslateY = useSharedValue(12);

  useEffect(() => {
    sparkOpacity.value = withRepeat(
      withTiming(0.35, { duration: LIVE_PULSE_MS, easing: EASE_OUT }),
      -1,
      true,
    );
    orbitRotation.value = withRepeat(
      withTiming(360, { duration: AI_ORBIT_MS, easing: EASE_OUT }),
      -1,
      false,
    );
    heroOpacity.value = withTiming(1, { duration: AI_STEP_ENTER_MS, easing: EASE_OUT });
    heroTranslateY.value = withTiming(0, { duration: AI_STEP_ENTER_MS, easing: EASE_OUT });
  }, [sparkOpacity, orbitRotation, heroOpacity, heroTranslateY]);

  const sparkStyle = useAnimatedStyle(() => ({ opacity: sparkOpacity.value }));
  const orbitStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${orbitRotation.value}deg` }],
  }));
  const heroStyle = useAnimatedStyle(() => ({
    opacity: heroOpacity.value,
    transform: [{ translateY: heroTranslateY.value }],
  }));

  return (
    <Animated.View style={heroStyle} className="items-center gap-2 mb-8">
      <View className="w-[72px] h-[72px] items-center justify-center">
        <Animated.View
          style={[orbitStyle, { position: 'absolute', width: ORBIT_RADIUS * 2 + 12, height: ORBIT_RADIUS * 2 + 12 }]}
          className="items-center justify-center">
          {ORBIT_DOTS.map(dot => {
            const rad = (dot.angle * Math.PI) / 180;
            const x = Math.cos(rad) * ORBIT_RADIUS;
            const y = Math.sin(rad) * ORBIT_RADIUS;
            return (
              <View
                key={dot.angle}
                style={{
                  position: 'absolute',
                  left: ORBIT_RADIUS + 6 + x - dot.size / 2,
                  top: ORBIT_RADIUS + 6 + y - dot.size / 2,
                  width: dot.size,
                  height: dot.size,
                  borderRadius: dot.size / 2,
                  backgroundColor: '#818CF8',
                }}
              />
            );
          })}
        </Animated.View>
        <View className="w-14 h-14 rounded-2xl bg-primary-50 dark:bg-indigo-950 items-center justify-center border border-primary-100 dark:border-indigo-900">
          <Animated.View style={sparkStyle}>
            <Ionicons name="sparkles" size={28} color="#6366F1" />
          </Animated.View>
        </View>
      </View>
      <Text className="text-xs font-semibold tracking-widest text-primary-600 uppercase">
        Sentiment Analysis
      </Text>
      <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-50">{ticker}</Text>
      {company && <Text className="text-sm text-zinc-500 dark:text-zinc-400">{company}</Text>}
      <Text className="text-xs text-zinc-500 dark:text-zinc-400 text-center mt-1 px-6">
        Scoring live headlines and price trend — runs once per stock
      </Text>
    </Animated.View>
  );
};
