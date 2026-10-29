import React, { useEffect } from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import Animated, {
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withTiming,
} from 'react-native-reanimated';
import { formatDate } from '@utils/formatters';
import { LIVE_PULSE_MS, EASE_OUT } from '@theme/animation';

type DashboardHeaderProps = {
  userName?: string;
  onNotificationsPress?: () => void;
};

export const DashboardHeader = ({ userName, onNotificationsPress }: DashboardHeaderProps) => {
  const liveOpacity = useSharedValue(1);

  useEffect(() => {
    liveOpacity.value = withRepeat(
      withTiming(0.55, { duration: LIVE_PULSE_MS, easing: EASE_OUT }),
      -1,
      true,
    );
  }, [liveOpacity]);

  const liveStyle = useAnimatedStyle(() => ({ opacity: liveOpacity.value }));

  return (
    <View className="flex-row items-center justify-between">
      <View>
        <Text className="text-xs text-zinc-500 dark:text-zinc-400">
          {formatDate(new Date(), { weekday: 'long', month: 'long', day: 'numeric' })}
        </Text>
        <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50 mt-0.5">
          {userName ? `Hey, ${userName}` : 'PulseIQ'}
        </Text>
      </View>
      <View className="flex-row items-center gap-2">
        <Animated.View
          style={liveStyle}
          className="flex-row items-center gap-1.5 px-2.5 py-1 rounded-full bg-green-50 dark:bg-green-950">
          <Ionicons name="radio-button-on" size={10} color="#22C55E" />
          <Text className="text-xs font-semibold text-green-600">Live</Text>
        </Animated.View>
        {onNotificationsPress && (
          <PressableScale
            onPress={onNotificationsPress}
            className="w-9 h-9 rounded-full bg-white dark:bg-zinc-900 border border-zinc-200 dark:border-zinc-700 items-center justify-center">
            <Ionicons name="notifications-outline" size={18} color="#71717A" />
          </PressableScale>
        )}
      </View>
    </View>
  );
};
