import React from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { gradientForChange, gradientForScore, GRADIENTS } from '@theme/gradients';

type MiniBarChartProps = {
  values?: number[];
  changePercent?: number;
  score?: number;
  width?: number;
  height?: number;
  barCount?: number;
};

export const MiniBarChart = ({
  values,
  changePercent,
  score,
  width = 56,
  height = 28,
  barCount = 6,
}: MiniBarChartProps) => {
  const data =
    values && values.length > 0
      ? values.slice(-barCount)
      : Array.from({ length: barCount }, (_, i) => 30 + i * 8 + (score ? score / barCount : 0));

  const max = Math.max(...data, 1);
  const stops =
    changePercent !== undefined
      ? gradientForChange(changePercent)
      : score !== undefined
        ? gradientForScore(score)
        : GRADIENTS.indigoSoft;

  const gap = 3;
  const barWidth = (width - gap * (barCount - 1)) / barCount;

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="miniBarGrad" x1="0" y1="1" x2="0" y2="0">
            <Stop offset="0" stopColor={stops[0]} />
            <Stop offset="1" stopColor={stops[1]} />
          </LinearGradient>
        </Defs>
        {data.map((v, i) => {
          const barH = Math.max(4, (v / max) * height);
          const x = i * (barWidth + gap);
          const y = height - barH;
          return (
            <Rect
              key={i}
              x={x}
              y={y}
              width={barWidth}
              height={barH}
              rx={2}
              fill="url(#miniBarGrad)"
            />
          );
        })}
      </Svg>
    </View>
  );
};
