import React from 'react';
import { View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { gradientForChange } from '@theme/gradients';

type PriceLineChartProps = {
  values: number[];
  changePercent: number;
  width?: number;
  height?: number;
};

const buildPath = (values: number[], width: number, height: number, pad = 6): string => {
  if (values.length === 0) return '';
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;

  return values
    .map((value, index) => {
      const x = pad + index * step;
      const y = pad + (1 - (value - min) / span) * (height - pad * 2);
      return `${index === 0 ? 'M' : 'L'}${x.toFixed(2)},${y.toFixed(2)}`;
    })
    .join(' ');
};

const lastPoint = (values: number[], width: number, height: number, pad = 6) => {
  if (values.length === 0) return null;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const index = values.length - 1;
  const step = values.length > 1 ? (width - pad * 2) / (values.length - 1) : 0;
  return {
    x: pad + index * step,
    y: pad + (1 - (values[index] - min) / span) * (height - pad * 2),
  };
};

export const PriceLineChart = ({
  values,
  changePercent,
  width = 320,
  height = 160,
}: PriceLineChartProps) => {
  if (values.length < 2) {
    return <View style={{ width, height }} />;
  }

  const [strokeStart, strokeEnd] = gradientForChange(changePercent);
  const path = buildPath(values, width, height);
  const end = lastPoint(values, width, height);

  return (
    <View style={{ width, height }}>
      <Svg width={width} height={height}>
        <Defs>
          <LinearGradient id="priceLineGrad" x1="0" y1="0" x2="1" y2="0">
            <Stop offset="0" stopColor={strokeStart} />
            <Stop offset="1" stopColor={strokeEnd} />
          </LinearGradient>
        </Defs>
        <Path d={path} stroke="url(#priceLineGrad)" strokeWidth={2.5} fill="none" strokeLinejoin="round" strokeLinecap="round" />
        {end ? <Circle cx={end.x} cy={end.y} r={4} fill={strokeEnd} /> : null}
      </Svg>
    </View>
  );
};
