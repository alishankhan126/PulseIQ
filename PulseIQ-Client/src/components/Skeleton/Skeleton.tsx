import React, { useEffect } from 'react';
import { View } from 'react-native';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
  Easing,
} from 'react-native-reanimated';

type SkeletonProps = {
  width?: number | string;
  height?: number;
  borderRadius?: number;
  flex?: number;
  className?: string;
};

const SHIMMER_DURATION = 1500;

export const Skeleton = ({ width = '100%', height = 16, borderRadius = 8, flex, className }: SkeletonProps) => {
  const opacity = useSharedValue(0.3);

  useEffect(() => {
    opacity.value = withRepeat(
      withTiming(0.7, { duration: SHIMMER_DURATION / 2, easing: Easing.inOut(Easing.ease) }),
      -1,
      true,
    );
  }, [opacity]);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[animatedStyle, { width: width as any, height, borderRadius, flex }]}
      className={`bg-zinc-200 dark:bg-zinc-800 ${className ?? ''}`}
    />
  );
};

export const SkeletonCard = ({ className }: { className?: string }) => (
  <View className={`bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 p-4 gap-3 ${className ?? ''}`}>
    <View className="flex-row items-center gap-3">
      <Skeleton width={40} height={40} borderRadius={12} />
      <View className="flex-1 gap-2">
        <Skeleton width="60%" height={14} />
        <Skeleton width="40%" height={10} />
      </View>
    </View>
    <Skeleton width="85%" height={14} />
    <Skeleton width="70%" height={10} />
    <View className="flex-row justify-between items-center">
      <Skeleton width={80} height={10} />
      <Skeleton width={60} height={22} borderRadius={999} />
    </View>
  </View>
);

export const SkeletonEventDetail = () => (
  <View className="p-5 gap-4">
    <View className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 p-6 items-center gap-3">
      <Skeleton width={56} height={56} borderRadius={16} />
      <Skeleton width={80} height={18} />
      <Skeleton width={140} height={12} />
    </View>
    <Skeleton width="100%" height={48} borderRadius={12} />
    <View className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 p-4 gap-3">
      <Skeleton width="40%" height={14} />
      <Skeleton width="100%" height={12} />
      <Skeleton width="100%" height={12} />
      <Skeleton width="65%" height={12} />
    </View>
    <View className="flex-row flex-wrap gap-2">
      {[80, 100, 70].map((w, i) => (
        <Skeleton key={i} width={w} height={28} borderRadius={999} />
      ))}
    </View>
    <View className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 p-4 gap-2">
      {[1, 2, 3].map(i => (
        <View key={i} className="flex-row gap-2 items-center">
          <Skeleton width={8} height={8} borderRadius={4} />
          <Skeleton width={`${70 + i * 10}%`} height={12} />
        </View>
      ))}
    </View>
  </View>
);

export const SkeletonDashboardHeader = () => (
  <View className="flex-row justify-between items-center">
    <View className="gap-1.5">
      <Skeleton width={140} height={22} />
      <Skeleton width={100} height={12} />
    </View>
    <Skeleton width={40} height={40} borderRadius={12} />
  </View>
);

export const SkeletonMarketCard = () => (
  <View className="bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 p-4 gap-2.5">
    <View className="flex-row justify-between items-center">
      <Skeleton width={60} height={14} />
      <Skeleton width={50} height={14} />
    </View>
    <Skeleton width={90} height={22} />
    <Skeleton width={70} height={10} />
  </View>
);

export const SkeletonSentimentRow = () => (
  <View className="flex-row items-center gap-3 bg-white dark:bg-zinc-900 rounded-2xl border border-zinc-100/90 dark:border-zinc-800 px-4 py-3.5 mb-2.5">
    <Skeleton width={48} height={48} borderRadius={24} />
    <View className="flex-1 gap-1.5">
      <View className="flex-row items-center gap-2">
        <Skeleton width={60} height={14} />
        <Skeleton width={50} height={18} borderRadius={999} />
      </View>
      <Skeleton width="50%" height={10} />
      <Skeleton width="30%" height={10} />
    </View>
    <View className="items-end gap-1">
      <Skeleton width={50} height={16} />
      <Skeleton width={30} height={10} />
    </View>
  </View>
);
