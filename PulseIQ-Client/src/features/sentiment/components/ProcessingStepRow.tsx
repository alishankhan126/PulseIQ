import React, { useEffect } from 'react';
import { View, Text, ActivityIndicator } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withTiming,
} from 'react-native-reanimated';
import {
  AI_STEP_ENTER_MS,
  AI_STEP_STAGGER_MS,
  AI_STEP_TRANSITION_MS,
  EASE_OUT,
} from '@theme/animation';
import { AI_PROCESSING_STEPS } from '@features/sentiment/constants';

export type StepStatus = 'pending' | 'active' | 'complete';

export const STEP_ROW_HEIGHT = 58;
export const STEP_ROW_GAP = 12;

type Step = (typeof AI_PROCESSING_STEPS)[number];

type ProcessingStepRowProps = {
  step: Step;
  status: StepStatus;
  index: number;
  isLast?: boolean;
};

const StepIndicator = ({ status }: { status: StepStatus }) => {
  const checkScale = useSharedValue(0);

  useEffect(() => {
    if (status === 'complete') {
      checkScale.value = withTiming(1, { duration: AI_STEP_TRANSITION_MS, easing: EASE_OUT });
    } else {
      checkScale.value = 0;
    }
  }, [status, checkScale]);

  const checkStyle = useAnimatedStyle(() => ({
    transform: [{ scale: checkScale.value }],
    opacity: checkScale.value,
  }));

  if (status === 'complete') {
    return (
      <Animated.View
        style={checkStyle}
        className="w-7 h-7 rounded-full bg-green-500 items-center justify-center">
        <Ionicons name="checkmark" size={16} color="#FFFFFF" />
      </Animated.View>
    );
  }

  if (status === 'active') {
    return (
      <View className="w-7 h-7 items-center justify-center">
        <ActivityIndicator size="small" color="#6366F1" />
      </View>
    );
  }

  return (
    <View className="w-7 h-7 rounded-full border-2 border-zinc-200 dark:border-zinc-700 bg-transparent" />
  );
};

const borderColorForStatus = (status: StepStatus) => {
  if (status === 'active') return 'rgba(99, 102, 241, 0.5)';
  if (status === 'complete') return 'rgba(34, 197, 94, 0.4)';
  return 'transparent';
};

const backgroundForStatus = (status: StepStatus) => {
  if (status === 'active') return 'rgba(238, 242, 255, 0.8)';
  if (status === 'complete') return 'rgba(220, 252, 231, 0.5)';
  return 'transparent';
};

export const ProcessingStepRow = ({ step, status, index, isLast = false }: ProcessingStepRowProps) => {
  const enterOpacity = useSharedValue(0);
  const detailOpacity = useSharedValue(0);

  useEffect(() => {
    const delay = index * AI_STEP_STAGGER_MS;
    enterOpacity.value = withDelay(
      delay,
      withTiming(1, { duration: AI_STEP_ENTER_MS, easing: EASE_OUT }),
    );
  }, [index, enterOpacity]);

  useEffect(() => {
    if (status === 'active' || status === 'complete') {
      detailOpacity.value = withTiming(1, { duration: AI_STEP_TRANSITION_MS, easing: EASE_OUT });
    } else {
      detailOpacity.value = withTiming(0, { duration: AI_STEP_TRANSITION_MS, easing: EASE_OUT });
    }
  }, [status, detailOpacity]);

  const rowStyle = useAnimatedStyle(() => ({
    opacity: enterOpacity.value,
  }));

  const detailStyle = useAnimatedStyle(() => ({
    opacity: detailOpacity.value,
  }));

  return (
    <Animated.View style={[rowStyle, { flex: 1, marginBottom: isLast ? 0 : STEP_ROW_GAP }]}>
      <View
        style={{
          minHeight: STEP_ROW_HEIGHT,
          borderWidth: 1,
          borderRadius: 12,
          paddingHorizontal: 12,
          paddingVertical: 10,
          overflow: 'hidden',
          borderColor: borderColorForStatus(status),
          backgroundColor: backgroundForStatus(status),
        }}>
        <View className="flex-row items-center gap-2">
          <Ionicons
            name={step.icon}
            size={14}
            color={
              status === 'complete' ? '#22C55E' : status === 'active' ? '#6366F1' : '#A1A1AA'
            }
          />
          <Text
            className={`text-sm font-semibold flex-1 ${
              status === 'pending'
                ? 'text-zinc-500 dark:text-zinc-400'
                : 'text-zinc-900 dark:text-zinc-50'
            }`}
            numberOfLines={1}>
            {step.label}
          </Text>
          {status === 'active' && (
            <Text className="text-primary-500 font-medium text-xs">···</Text>
          )}
          {status === 'complete' && (
            <Ionicons name="checkmark-circle" size={16} color="#22C55E" />
          )}
        </View>
        <Animated.View style={[detailStyle, { height: 18, marginTop: 4 }]}>
          <Text className="text-xs text-zinc-500 dark:text-zinc-400 ml-5" numberOfLines={1}>
            {step.detail}
          </Text>
        </Animated.View>
      </View>
    </Animated.View>
  );
};

export const ProcessingStepIndicator = StepIndicator;
