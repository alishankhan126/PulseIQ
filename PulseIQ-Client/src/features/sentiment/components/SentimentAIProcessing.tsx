import React, { useEffect, useState, useCallback, useRef } from 'react';
import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { AI_PROCESSING_STEPS } from '@features/sentiment/constants';
import {
  AI_EXIT_MS,
  AI_STEP_ACTIVE_MS,
  AI_SUCCESS_HOLD_MS,
  EASE_OUT,
} from '@theme/animation';
import { ProcessingHero } from './ProcessingHero';
import {
  ProcessingStepRow,
  StepStatus,
  ProcessingStepIndicator,
  STEP_ROW_HEIGHT,
  STEP_ROW_GAP,
} from './ProcessingStepRow';

type Phase = 'processing' | 'success' | 'exiting';

const STEPS_CARD_MIN_HEIGHT =
  AI_PROCESSING_STEPS.length * STEP_ROW_HEIGHT +
  (AI_PROCESSING_STEPS.length - 1) * STEP_ROW_GAP;

type SentimentAIProcessingProps = {
  ticker: string;
  company?: string;
  onSuccessStart?: () => void;
  onComplete: () => void;
};

const POLL_MS = 100;

export const SentimentAIProcessing = ({
  ticker,
  company,
  onSuccessStart,
  onComplete,
}: SentimentAIProcessingProps) => {
  const tabBarPadding = useTabBarContentPadding(8);

  const [activeIndex, setActiveIndex] = useState(0);
  const [phase, setPhase] = useState<Phase>('processing');
  const containerOpacity = useSharedValue(1);
  const successScale = useSharedValue(0);
  const successOpacity = useSharedValue(0);

  const startTimeRef = useRef<number | null>(null);
  const pollIdRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const lastIndexRef = useRef(-1);
  const completedRef = useRef(false);

  const onSuccessStartRef = useRef(onSuccessStart);
  const onCompleteRef = useRef(onComplete);
  onSuccessStartRef.current = onSuccessStart;
  onCompleteRef.current = onComplete;

  const isProcessing = phase === 'processing';
  const isSuccessPhase = phase === 'success' || phase === 'exiting';

  const getStatus = useCallback(
    (index: number): StepStatus => {
      if (!isProcessing || index < activeIndex) return 'complete';
      if (index === activeIndex) return 'active';
      return 'pending';
    },
    [activeIndex, isProcessing],
  );

  const stopDriver = useCallback(() => {
    if (pollIdRef.current !== null) {
      clearInterval(pollIdRef.current);
      pollIdRef.current = null;
    }
    startTimeRef.current = null;
  }, []);

  useEffect(() => {
    if (phase !== 'processing') {
      stopDriver();
      return;
    }

    if (pollIdRef.current !== null) return;

    completedRef.current = false;
    lastIndexRef.current = -1;
    startTimeRef.current = Date.now();
    setActiveIndex(0);

    pollIdRef.current = setInterval(() => {
      if (startTimeRef.current === null || completedRef.current) return;

      const elapsed = Date.now() - startTimeRef.current;
      const stepIndex = Math.floor(elapsed / AI_STEP_ACTIVE_MS);

      if (stepIndex >= AI_PROCESSING_STEPS.length) {
        completedRef.current = true;
        stopDriver();
        setActiveIndex(AI_PROCESSING_STEPS.length);
        onSuccessStartRef.current?.();
        setPhase('success');
        successScale.value = withTiming(1, { duration: AI_EXIT_MS, easing: EASE_OUT });
        successOpacity.value = withTiming(1, { duration: AI_EXIT_MS, easing: EASE_OUT });
        return;
      }

      if (stepIndex !== lastIndexRef.current) {
        lastIndexRef.current = stepIndex;
        setActiveIndex(stepIndex);
      }
    }, POLL_MS);

    return () => stopDriver();
  }, [phase, stopDriver, successOpacity, successScale]);

  useEffect(() => {
    if (phase === 'success') {
      const holdTimer = setTimeout(() => {
        setPhase('exiting');
      }, AI_SUCCESS_HOLD_MS);

      return () => clearTimeout(holdTimer);
    }

    if (phase === 'exiting') {
      containerOpacity.value = withTiming(0, { duration: AI_EXIT_MS, easing: EASE_OUT });
      successOpacity.value = withTiming(0, { duration: AI_EXIT_MS, easing: EASE_OUT });

      const completeTimer = setTimeout(() => {
        onCompleteRef.current();
      }, AI_EXIT_MS);

      return () => clearTimeout(completeTimer);
    }
  }, [phase, containerOpacity, successOpacity]);

  const containerStyle = useAnimatedStyle(() => ({
    opacity: containerOpacity.value,
  }));

  const successStyle = useAnimatedStyle(() => ({
    opacity: successOpacity.value,
    transform: [{ scale: successScale.value }],
  }));

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
      <Animated.View style={containerStyle} className="flex-1 px-5 pt-6">
        {isSuccessPhase ? (
          <Animated.View style={successStyle} className="flex-1 items-center justify-center">
            <View className="w-full items-center px-4">
              <View className="w-20 h-20 rounded-full bg-green-500 items-center justify-center mb-4">
                <Ionicons name="checkmark" size={40} color="#FFFFFF" />
              </View>
              <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Analysis ready</Text>
              <Text className="text-sm text-zinc-500 dark:text-zinc-400 mt-1 text-center">
                {ticker} sentiment report
              </Text>
            </View>
          </Animated.View>
        ) : (
          <>
            <ProcessingHero ticker={ticker} company={company} />

            <View className="flex-1 justify-center min-h-0 mt-4">
              <View
                className="rounded-3xl border-2 border-primary-200 dark:border-indigo-800 bg-white/90 dark:bg-zinc-900/90 p-4"
                style={{ minHeight: STEPS_CARD_MIN_HEIGHT }}>
                {AI_PROCESSING_STEPS.map((step, index) => {
                  const status = getStatus(index);
                  const isLast = index === AI_PROCESSING_STEPS.length - 1;

                  return (
                    <View key={step.id} className="flex-row gap-3">
                      <View className="pt-1">
                        <ProcessingStepIndicator status={status} />
                      </View>
                      <ProcessingStepRow step={step} status={status} index={index} isLast={isLast} />
                    </View>
                  );
                })}
              </View>
            </View>

            <View className="gap-2 mt-4" style={{ paddingBottom: tabBarPadding }}>
              {/* <View className="flex-row justify-between items-center">
                <Text className="text-xs font-medium text-zinc-500 dark:text-zinc-400">
                  Step {Math.min(activeIndex + 1, AI_PROCESSING_STEPS.length)} of{' '}
                  {AI_PROCESSING_STEPS.length}
                </Text>
                <Text className="text-xs font-semibold text-primary-600">{Math.round(progress)}%</Text>
              </View>
              <ProcessingProgressBar progress={progress} height={6} /> */}
            </View>
          </>
        )}
      </Animated.View>
    </SafeAreaView>
  );
};
