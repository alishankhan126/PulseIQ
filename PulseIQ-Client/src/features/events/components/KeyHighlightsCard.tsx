import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';

type KeyHighlightsCardProps = {
  highlights: string[];
};

export const KeyHighlightsCard = ({ highlights }: KeyHighlightsCardProps) => (
  <Card className="gap-3">
    <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase">
      Key Highlights
    </Text>
    {highlights.map((item, i) => (
      <View key={i} className="flex-row items-start gap-2.5">
        <Ionicons name="checkmark-circle" size={18} color="#6366F1" style={{ marginTop: 1 }} />
        <Text className="text-sm text-zinc-600 dark:text-zinc-300 leading-relaxed flex-1">{item}</Text>
      </View>
    ))}
  </Card>
);
