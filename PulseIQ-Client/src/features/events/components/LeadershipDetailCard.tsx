import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { LeadershipData } from '@/types/index';

type LeadershipDetailCardProps = {
  data: LeadershipData;
  marketImpact?: string;
};

export const LeadershipDetailCard = ({ data, marketImpact }: LeadershipDetailCardProps) => (
  <Card className="gap-3">
    <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
      Leadership Change
    </Text>

    {marketImpact && (
      <View className="flex-row items-center gap-2 bg-primary-50 dark:bg-indigo-950 rounded-xl p-3">
        <Ionicons name="pulse-outline" size={18} color="#6366F1" />
        <Text className="text-sm font-semibold text-primary-600 flex-1">{marketImpact}</Text>
      </View>
    )}

    <View className="flex-row gap-3">
      {data.outgoingPerson && (
        <View className="flex-1 bg-red-50 dark:bg-red-950 rounded-xl p-3">
          <View className="flex-row items-center gap-1 mb-1">
            <Ionicons name="log-out-outline" size={12} color="#DC2626" />
            <Text className="text-xs text-red-600">Outgoing</Text>
          </View>
          <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{data.outgoingPerson}</Text>
          <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{data.role}</Text>
        </View>
      )}
      {data.incomingPerson && (
        <View className="flex-1 bg-green-50 dark:bg-green-950 rounded-xl p-3">
          <View className="flex-row items-center gap-1 mb-1">
            <Ionicons name="log-in-outline" size={12} color="#15803D" />
            <Text className="text-xs text-green-700">Incoming</Text>
          </View>
          <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{data.incomingPerson}</Text>
          <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{data.role}</Text>
        </View>
      )}
    </View>

    {data.effectiveDate && (
      <View className="flex-row justify-between">
        <Text className="text-xs text-zinc-500 dark:text-zinc-400">Effective Date</Text>
        <Text className="text-xs font-medium text-zinc-700 dark:text-zinc-300">{data.effectiveDate}</Text>
      </View>
    )}

    {data.reason && (
      <View>
        <Text className="text-xs text-zinc-500 dark:text-zinc-400 mb-1">Context</Text>
        <Text className="text-sm text-zinc-500 dark:text-zinc-400 leading-relaxed">{data.reason}</Text>
      </View>
    )}
  </Card>
);
