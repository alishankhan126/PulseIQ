import React, { useCallback, useState, useEffect } from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Skeleton } from '@components/Skeleton/Skeleton';
import { Button } from '@components/Button';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';
import { SentimentDetailScreenProps } from '@navigation/types';
import { sentimentService } from '@services/data';
import { SentimentData } from '@/types/index';
import { SentimentAIProcessing, SentimentDetailContent } from '@features/sentiment/components';
import { useSentimentProcessedStore } from '@features/sentiment/store/useSentimentProcessedStore';
import { useSentimentStore } from '@features/sentiment/store/useSentimentStore';
import { AI_EXIT_MS, EASE_OUT } from '@theme/animation';
import { addRecentSentiment } from '@utils/recentViews';

export const SentimentDetailScreen = ({ route, navigation }: SentimentDetailScreenProps) => {
  const { ticker } = route.params;
  const listedData = useSentimentStore(state => state.getByTicker(ticker));
  const isLoading = useSentimentStore(state => state.isLoading);
  const loadSentiment = useSentimentStore(state => state.loadSentiment);
  const alreadyProcessed = useSentimentProcessedStore(s => s.isProcessed(ticker));
  const markProcessed = useSentimentProcessedStore(s => s.markProcessed);

  const [detailData, setDetailData] = useState<SentimentData | null>(null);
  const [isFetchingDetail, setIsFetchingDetail] = useState(!listedData);
  const [fetchError, setFetchError] = useState<string | null>(null);
  const [retryCount, setRetryCount] = useState(0);

  const data = listedData ?? detailData;

  useEffect(() => {
    loadSentiment();
  }, [loadSentiment]);

  useEffect(() => {
    if (listedData) {
      setIsFetchingDetail(false);
      return;
    }

    let cancelled = false;
    setIsFetchingDetail(true);
    setFetchError(null);

    sentimentService
      .get(ticker)
      .then(response => {
        if (!cancelled) {
          setDetailData(response);
        }
      })
      .catch(error => {
        if (!cancelled) {
          setFetchError(error instanceof Error ? error.message : 'Could not load sentiment data');
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsFetchingDetail(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [ticker, listedData, retryCount]);

  const [revealed, setRevealed] = useState(alreadyProcessed);
  const loaderOpacity = useSharedValue(alreadyProcessed ? 0 : 1);
  const contentOpacity = useSharedValue(alreadyProcessed ? 1 : 0);

  const handleSuccessStart = useCallback(() => {
    markProcessed(ticker);
    navigation.setOptions({ title: `${ticker} Analysis` });
  }, [ticker, markProcessed, navigation]);

  const handleProcessingComplete = useCallback(() => {
    loaderOpacity.value = withTiming(0, { duration: AI_EXIT_MS, easing: EASE_OUT });
    contentOpacity.value = withTiming(1, { duration: AI_EXIT_MS, easing: EASE_OUT });
    setRevealed(true);
  }, [loaderOpacity, contentOpacity]);

  useEffect(() => {
    if (alreadyProcessed) {
      navigation.setOptions({ title: `${ticker} Analysis` });
      addRecentSentiment(ticker);
    }
  }, [alreadyProcessed, ticker, navigation]);

  useEffect(() => {
    if (revealed && data) {
      addRecentSentiment(ticker);
    }
  }, [revealed, data, ticker]);

  const loaderStyle = useAnimatedStyle(() => ({
    opacity: loaderOpacity.value,
  }));

  const contentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
  }));

  if (!data) {
    if (isFetchingDetail || isLoading) {
      return (
        <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
          <View className="p-5 gap-4">
            <View className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 p-6 items-center gap-3">
              <Skeleton width={80} height={80} borderRadius={40} />
              <Skeleton width={120} height={18} />
              <Skeleton width={160} height={12} />
            </View>
            {[1, 2, 3].map(i => (
              <View key={i} className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 p-4 gap-3">
                <Skeleton width={`${40 + i * 15}%`} height={14} />
                <Skeleton width="100%" height={100} borderRadius={8} />
              </View>
            ))}
          </View>
        </SafeAreaView>
      );
    }
    return (
      <SafeAreaView className="flex-1 items-center justify-center bg-zinc-50 dark:bg-zinc-950 gap-3">
        <Ionicons name="newspaper-outline" size={48} color="#D4D4D8" />
        <Text className="text-sm text-zinc-500 dark:text-zinc-400 text-center px-8">
          {fetchError ?? `No sentiment data for ${ticker}`}
        </Text>
        <Button
          title="Try Again"
          variant="ghost"
          onPress={() => {
            setFetchError(null);
            setRetryCount(count => count + 1);
          }}
        />
      </SafeAreaView>
    );
  }

  if (revealed) {
    return (
      <SentimentDetailContent
        data={data}
        onRequireAuth={() => navigation.getParent()?.navigate('Auth', { screen: 'Login' })}
      />
    );
  }

  return (
    <View className="flex-1 bg-zinc-50 dark:bg-zinc-950">
      <Animated.View style={[StyleSheet.absoluteFill, loaderStyle]}>
        <SentimentAIProcessing
          key={`processing-${data.ticker}`}
          ticker={data.ticker}
          company={data.company}
          onSuccessStart={handleSuccessStart}
          onComplete={handleProcessingComplete}
        />
      </Animated.View>
      <Animated.View style={[StyleSheet.absoluteFill, contentStyle]} pointerEvents="none">
        <SentimentDetailContent
          data={data}
          onRequireAuth={() => navigation.getParent()?.navigate('Auth', { screen: 'Login' })}
        />
      </Animated.View>
    </View>
  );
};
