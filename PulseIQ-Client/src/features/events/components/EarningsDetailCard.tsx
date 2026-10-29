import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { AnalystConsensus, EarningsData } from '@/types/index';

type EarningsDetailCardProps = {
  data: EarningsData;
  analystConsensus?: AnalystConsensus;
};

const EarningsChart = ({ data }: { data: EarningsData }) => {
  const hasActual = data.actualEPS !== undefined;
  const epsMax = Math.max(data.expectedEPS, data.actualEPS ?? 0) * 1.3;
  const revMax = Math.max(data.expectedRevenue, data.actualRevenue ?? 0) * 1.3;
  const expectedEpsH = (data.expectedEPS / epsMax) * 120;
  const actualEpsH = hasActual ? ((data.actualEPS ?? 0) / epsMax) * 120 : 0;
  const expectedRevH = (data.expectedRevenue / revMax) * 120;
  const actualRevH = hasActual ? ((data.actualRevenue ?? 0) / revMax) * 120 : 0;
  const beat = data.beat;

  return (
    <View className="gap-3">
      {beat !== undefined && (
        <View
          className="self-start flex-row items-center gap-1.5 px-3 py-1 rounded-full"
          style={{ backgroundColor: beat ? '#DCFCE7' : '#FEE2E2' }}>
          <Ionicons
            name={beat ? 'checkmark-circle' : 'close-circle'}
            size={14}
            color={beat ? '#15803D' : '#DC2626'}
          />
          <Text style={{ color: beat ? '#15803D' : '#DC2626', fontWeight: '700', fontSize: 13 }}>
            {beat
              ? `Beat by ${data.surprisePercent?.toFixed(1)}%`
              : `Missed by ${Math.abs(data.surprisePercent ?? 0).toFixed(1)}%`}
          </Text>
        </View>
      )}
      <View className="flex-row justify-around">
        {[
          {
            label: 'EPS (per share)',
            expected: data.expectedEPS,
            actual: data.actualEPS,
            expectedH: expectedEpsH,
            actualH: actualEpsH,
            prefix: '$',
            fixed: 2,
          },
          {
            label: 'Revenue ($B)',
            expected: data.expectedRevenue,
            actual: data.actualRevenue,
            expectedH: expectedRevH,
            actualH: actualRevH,
            prefix: '$',
            suffix: 'B',
            fixed: 1,
          },
        ].map(col => (
          <View key={col.label} className="items-center gap-1 flex-1">
            <Text className="text-xs text-zinc-500 dark:text-zinc-500 mb-1">{col.label}</Text>
            <View className="flex-row items-end gap-3 h-32 justify-center">
              <View className="items-center gap-1">
                <Text className="text-xs text-zinc-500 dark:text-zinc-500">
                  {col.prefix}
                  {col.expected.toFixed(col.fixed)}
                  {col.suffix}
                </Text>
                <View
                  style={{ width: 28, height: col.expectedH, backgroundColor: '#C7D2FE', borderRadius: 4 }}
                />
                <Text className="text-xs text-zinc-500 dark:text-zinc-500">Est.</Text>
              </View>
              {hasActual && col.actual !== undefined && (
                <View className="items-center gap-1">
                  <Text
                    className="text-xs font-semibold"
                    style={{ color: beat ? '#22C55E' : '#EF4444' }}>
                    {col.prefix}
                    {col.actual.toFixed(col.fixed)}
                    {col.suffix}
                  </Text>
                  <View
                    style={{
                      width: 28,
                      height: col.actualH,
                      backgroundColor: beat ? '#22C55E' : '#EF4444',
                      borderRadius: 4,
                    }}
                  />
                  <Text className="text-xs text-zinc-500 dark:text-zinc-500">Act.</Text>
                </View>
              )}
            </View>
          </View>
        ))}
      </View>
    </View>
  );
};

export const EarningsDetailCard = ({ data, analystConsensus }: EarningsDetailCardProps) => {
  const totalRatings = analystConsensus
    ? analystConsensus.buy + analystConsensus.hold + analystConsensus.sell
    : 0;

  return (
    <Card className="gap-3">
      <View className="flex-row items-center justify-between">
        <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-500 uppercase">
          Earnings Details
        </Text>
        <View className="px-2 py-0.5 rounded-full bg-zinc-100 dark:bg-zinc-800">
          <Text className="text-xs font-semibold text-zinc-600 dark:text-zinc-300">{data.period}</Text>
        </View>
      </View>

      {analystConsensus && totalRatings > 0 && (
        <View className="bg-zinc-50 dark:bg-zinc-900 rounded-xl p-3 gap-2">
          <Text className="text-xs text-zinc-500 dark:text-zinc-500">Analyst Consensus</Text>
          <View className="flex-row gap-3">
            {[
              { label: 'Buy', count: analystConsensus.buy, color: '#22C55E' },
              { label: 'Hold', count: analystConsensus.hold, color: '#9CA3AF' },
              { label: 'Sell', count: analystConsensus.sell, color: '#EF4444' },
            ].map(r => (
              <View key={r.label} className="flex-1 items-center">
                <Text className="text-lg font-bold" style={{ color: r.color }}>
                  {r.count}
                </Text>
                <Text className="text-xs text-zinc-500">{r.label}</Text>
              </View>
            ))}
          </View>
          {analystConsensus.targetPrice && (
            <Text className="text-xs text-zinc-500 dark:text-zinc-500 text-center">
              Avg. price target: ${analystConsensus.targetPrice}
            </Text>
          )}
        </View>
      )}

      <EarningsChart data={data} />
    </Card>
  );
};
