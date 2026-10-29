import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Path, Circle, Line } from 'react-native-svg';
import { Card } from '@components/Card';
import { SentimentData } from '@/types/index';
import { SectionHeader } from '@components/charts';

type WatchlistPerformanceCardProps = {
  items: SentimentData[];
};

type SeriesPoint = { score: number; day: number };

const CHART_W = 300;
const CHART_H = 140;
const PAD = { top: 10, bottom: 24, left: 10, right: 10 };
const PLOT_W = CHART_W - PAD.left - PAD.right;
const PLOT_H = CHART_H - PAD.top - PAD.bottom;

function buildSeries(item: SentimentData): SeriesPoint[] {
  if (!item.history || item.history.length < 2) {
    return [{ day: 0, score: item.score }, { day: 6, score: item.score }];
  }
  return item.history.map((h, i) => ({
    day: (i / Math.max(item.history.length - 1, 1)) * 6,
    score: h.score,
  }));
}

function seriesToPath(series: SeriesPoint[]): string {
  return series
    .map((p, i) => {
      const x = PAD.left + (p.day / 6) * PLOT_W;
      const y = PAD.top + (1 - p.score / 100) * PLOT_H;
      return `${i === 0 ? 'M' : 'L'}${x},${y}`;
    })
    .join(' ');
}

const COLORS = ['#6366F1', '#22C55E', '#F59E0B', '#EC4899', '#06B6D4'];

export const WatchlistPerformanceCard = ({ items }: WatchlistPerformanceCardProps) => {
  if (items.length === 0) return null;

  return (
    <View className="gap-3">
      <SectionHeader icon="trending-up-outline" title="Watchlist Performance (7d)" />
      <Card className="p-0 overflow-hidden">
        <Svg width="100%" height={CHART_H} viewBox={`0 0 ${CHART_W} ${CHART_H}`}>
          {[25, 50, 75].map(l => {
            const y = PAD.top + (1 - l / 100) * PLOT_H;
            return (
              <Line
                key={l}
                x1={PAD.left}
                y1={y}
                x2={CHART_W - PAD.right}
                y2={y}
                stroke="#E4E4E7"
                strokeWidth={0.5}
                strokeDasharray="4,4"
              />
            );
          })}

          {items.map((item, idx) => {
            const series = buildSeries(item);
            const color = COLORS[idx % COLORS.length];
            return (
              <Path
                key={item.ticker}
                d={seriesToPath(series)}
                stroke={color}
                strokeWidth={2}
                fill="none"
                strokeLinejoin="round"
                strokeLinecap="round"
              />
            );
          })}

          {items.map((item, idx) => {
            const series = buildSeries(item);
            const last = series[series.length - 1];
            const color = COLORS[idx % COLORS.length];
            const cx = PAD.left + (last.day / 6) * PLOT_W;
            const cy = PAD.top + (1 - last.score / 100) * PLOT_H;
            return <Circle key={item.ticker} cx={cx} cy={cy} r={3} fill={color} />;
          })}
        </Svg>

        <View className="flex-row flex-wrap gap-x-4 gap-y-1 px-4 pb-3 justify-center">
          {items.map((item, idx) => {
            const color = COLORS[idx % COLORS.length];
            return (
              <View key={item.ticker} className="flex-row items-center gap-1.5">
                <View className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: color }} />
                <Text className="text-xs text-zinc-600 dark:text-zinc-400">
                  {item.ticker} — {item.score}
                </Text>
              </View>
            );
          })}
        </View>
      </Card>
    </View>
  );
};
