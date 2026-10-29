import React, { useRef, useState } from 'react';
import { PressableScale } from '@components/PressableScale';
import {
  View,
  Text,
  FlatList,
  Dimensions,
  ListRenderItemInfo,
  ViewToken,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { useGlobalStore } from '@store/useGlobalStore';
import { OnboardingScreenProps } from '@navigation/types';

const { width } = Dimensions.get('window');

type Step = {
  id: string;
  icon: string;
  iconColor: string;
  iconBg: string;
  iconBgDark: string;
  title: string;
  description: string;
};

const STEPS: Step[] = [
  {
    id: '1',
    icon: 'bar-chart-outline',
    iconColor: '#6366F1',
    iconBg: '#EEF2FF',
    iconBgDark: '#1e1b4b',
    title: 'Track Financial Events',
    description:
      'Monitor IPOs, earnings reports, and major corporate events from hundreds of companies — all in one place.',
  },
  {
    id: '2',
    icon: 'pulse-outline',
    iconColor: '#0D9488',
    iconBg: '#F0FDFA',
    iconBgDark: '#042f2e',
      title: 'News Sentiment Scoring',
      description:
        'Scores recent news headlines against the real 5-day price trend to show a clear bullish or bearish reading on any stock.',
  },
  {
    id: '3',
    icon: 'shield-checkmark-outline',
    iconColor: '#7C3AED',
    iconBg: '#F5F3FF',
    iconBgDark: '#2e1065',
    title: 'Your Edge in the Market',
    description:
      'Sign in to unlock personalized watchlists and alerts. Or explore all public data freely without an account.',
  },
];

export const OnboardingScreen = ({ navigation: _navigation }: OnboardingScreenProps) => {
  const [activeIndex, setActiveIndex] = useState(0);
  const flatListRef = useRef<FlatList>(null);
  const completeOnboarding = useGlobalStore(s => s.completeOnboarding);

  const onViewableItemsChanged = useRef(
    ({ viewableItems }: { viewableItems: ViewToken[] }) => {
      if (viewableItems.length > 0 && viewableItems[0].index !== null) {
        setActiveIndex(viewableItems[0].index);
      }
    },
  ).current;

  const handleNext = () => {
    if (activeIndex < STEPS.length - 1) {
      flatListRef.current?.scrollToIndex({ index: activeIndex + 1, animated: true });
    } else {
      completeOnboarding();
    }
  };

  const handleSkip = () => {
    completeOnboarding();
  };

  const isLast = activeIndex === STEPS.length - 1;

  const renderItem = ({ item }: ListRenderItemInfo<Step>) => (
    <View style={{ width }} className="flex-1 items-center justify-center px-8">
      <View
        className="w-32 h-32 rounded-3xl items-center justify-center mb-10"
        style={{ backgroundColor: item.iconBg }}>
        <Ionicons name={item.icon} size={60} color={item.iconColor} />
      </View>
      <Text
        className="text-3xl font-bold text-zinc-900 dark:text-zinc-50 text-center mb-4"
        style={{ letterSpacing: -0.5 }}>
        {item.title}
      </Text>
      <Text className="text-base text-zinc-500 dark:text-zinc-400 text-center leading-relaxed">
        {item.description}
      </Text>
    </View>
  );

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-zinc-950">
      <View className="flex-row justify-end px-6 pt-2 h-12 items-center">
        {!isLast && (
          <PressableScale onPress={handleSkip} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text className="text-sm font-medium text-zinc-500 dark:text-zinc-400">Skip</Text>
          </PressableScale>
        )}
      </View>

      <FlatList
        ref={flatListRef}
        data={STEPS}
        keyExtractor={item => item.id}
        renderItem={renderItem}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onViewableItemsChanged={onViewableItemsChanged}
        viewabilityConfig={{ viewAreaCoveragePercentThreshold: 50 }}
        scrollEventThrottle={16}
        className="flex-1"
      />

      <View className="px-6 pb-8 gap-8">
        <View className="flex-row justify-center gap-2">
          {STEPS.map((_, i) => (
            <View
              key={i}
              className="h-1.5 rounded-full"
              style={{
                width: i === activeIndex ? 24 : 8,
                backgroundColor: i === activeIndex ? '#6366F1' : '#D4D4D8',
              }}
            />
          ))}
        </View>

        <PressableScale
          onPress={handleNext}
          
          className="h-14 rounded-2xl bg-primary-500 items-center justify-center flex-row gap-2">
          <Text className="text-white font-semibold text-base">
            {isLast ? 'Get Started' : 'Continue'}
          </Text>
          {!isLast && <Ionicons name="arrow-forward" size={18} color="#fff" />}
        </PressableScale>
      </View>
    </SafeAreaView>
  );
};
