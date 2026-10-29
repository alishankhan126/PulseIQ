import React from 'react';
import { View, Text } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { FinancialEvent, IPOData } from '@/types/index';

type IPODetailCardProps = {
  data: IPOData;
  status: FinancialEvent['status'];
};

const TIMELINE_STEPS = [
  { key: 'announced', label: 'Announced' },
  { key: 'priced', label: 'Priced' },
  { key: 'listed', label: 'Listed' },
] as const;

const getTimelineStep = (status: FinancialEvent['status'], hasOffering: boolean): number => {
  if (status === 'completed') return 3;
  if (hasOffering) return 2;
  return 1;
};

export const IPODetailCard = ({ data, status }: IPODetailCardProps) => {
  const activeStep = getTimelineStep(status, !!data.offeringPrice);
  const hasPriceRange = data.priceRange.low > 0 || data.priceRange.high > 0;
  const maxVal = Math.max(data.expectedValuation, data.actualValuation ?? 0);

  return (
    <Card className="gap-3">
      <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-500 uppercase">
        IPO Details
      </Text>

      {status === 'upcoming' && data.expectedValuation > 0 && (
        <View className="bg-primary-50 dark:bg-indigo-950 rounded-xl p-3">
          <Text className="text-xs text-zinc-500 dark:text-zinc-500">Expected Valuation</Text>
          <Text className="text-xl font-bold text-primary-600 mt-0.5">
            ${(data.expectedValuation / 1e9).toFixed(1)}B
          </Text>
        </View>
      )}

      {data.actualValuation && (
        <View className="bg-primary-50 dark:bg-indigo-950 rounded-xl p-3">
          <Text className="text-xs text-zinc-500 dark:text-zinc-500">Valuation at Listing</Text>
          <Text className="text-xl font-bold text-primary-600 mt-0.5">
            ${(data.actualValuation / 1e9).toFixed(1)}B
          </Text>
          {data.changePercent !== undefined && (
            <Text
              className={`text-sm font-semibold mt-0.5 ${data.changePercent >= 0 ? 'text-green-500' : 'text-red-500'}`}>
              {data.changePercent >= 0 ? '+' : ''}
              {data.changePercent.toFixed(1)}% from offer price
            </Text>
          )}
        </View>
      )}

      {data.actualValuation && data.expectedValuation > 0 && (
        <View className="gap-2">
          <Text className="text-xs text-zinc-500 dark:text-zinc-500">Valuation vs Expected</Text>
          <View className="flex-row items-end gap-3 h-16">
            <View className="flex-1 items-center gap-1">
              <Text className="text-xs text-zinc-500">Expected</Text>
              <View
                style={{
                  width: '100%',
                  height: (data.expectedValuation / maxVal) * 48,
                  backgroundColor: '#C7D2FE',
                  borderRadius: 4,
                  maxHeight: 48,
                }}
              />
              <Text className="text-xs font-semibold text-zinc-600">
                ${(data.expectedValuation / 1e9).toFixed(1)}B
              </Text>
            </View>
            <View className="flex-1 items-center gap-1">
              <Text className="text-xs text-zinc-500">Actual</Text>
              <View
                style={{
                  width: '100%',
                  height: ((data.actualValuation ?? 0) / maxVal) * 48,
                  backgroundColor: '#6366F1',
                  borderRadius: 4,
                  maxHeight: 48,
                }}
              />
              <Text className="text-xs font-semibold text-primary-600">
                ${((data.actualValuation ?? 0) / 1e9).toFixed(1)}B
              </Text>
            </View>
          </View>
        </View>
      )}

      <View className="flex-row justify-between py-2">
        {TIMELINE_STEPS.map((step, i) => {
          const stepNum = i + 1;
          const done = stepNum <= activeStep;
          return (
            <View key={step.key} className="flex-1 items-center">
              <View
                className="w-7 h-7 rounded-full items-center justify-center mb-1"
                style={{ backgroundColor: done ? '#6366F1' : '#E4E4E7' }}>
                {done ? (
                  <Ionicons name="checkmark" size={14} color="#fff" />
                ) : (
                  <View className="w-2 h-2 rounded-full bg-zinc-300" />
                )}
              </View>
              <Text
                className={`text-xs ${done ? 'font-semibold text-primary-600' : 'text-zinc-500 dark:text-zinc-500'}`}>
                {step.label}
              </Text>
            </View>
          );
        })}
      </View>

      {[
        hasPriceRange
          ? { label: 'Price Range', value: `$${data.priceRange.low} – $${data.priceRange.high}` }
          : { label: 'Price Range', value: 'TBD — pricing not yet set' },
        data.offeringPrice ? { label: 'Offer Price', value: `$${data.offeringPrice}` } : undefined,
        data.openingPrice ? { label: 'Opening Price', value: `$${data.openingPrice}` } : undefined,
        { label: 'Exchange', value: data.exchange },
        { label: 'Shares Offered', value: `${(data.sharesOffered / 1e6).toFixed(1)}M shares` },
      ]
        .filter((row): row is { label: string; value: string } => Boolean(row))
        .map(row => (
          <View key={row.label} className="flex-row justify-between">
            <Text className="text-sm text-zinc-500 dark:text-zinc-500">{row.label}</Text>
            <Text className="text-sm font-semibold text-zinc-900 dark:text-zinc-50">{row.value}</Text>
          </View>
        ))}

      <View>
        <Text className="text-xs text-zinc-500 dark:text-zinc-500 mb-1">Underwriters</Text>
        <Text className="text-sm text-zinc-500 dark:text-zinc-500">{data.underwriters.join(' · ')}</Text>
      </View>
    </Card>
  );
};
