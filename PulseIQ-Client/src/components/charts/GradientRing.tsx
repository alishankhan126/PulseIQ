import React from 'react';
import { View, Text } from 'react-native';
import Svg, { Defs, LinearGradient, Stop, Circle } from 'react-native-svg';
import { gradientForScore } from '@theme/gradients';

type GradientRingProps = {
  score: number;
  size?: number;
};

export const GradientRing = ({ score, size = 48 }: GradientRingProps) => {
  const stops = gradientForScore(score);
  const r = size / 2;
  const stroke = 3;
  const inner = size - stroke * 2;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size}>
        <Defs>
          <LinearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
            <Stop offset="0" stopColor={stops[0]} />
            <Stop offset="1" stopColor={stops[1]} />
          </LinearGradient>
        </Defs>
        <Circle
          cx={r}
          cy={r}
          r={r - stroke}
          stroke="url(#ringGrad)"
          strokeWidth={stroke}
          fill="#F8FAFC"
        />
      </Svg>
      <View
        style={{
          position: 'absolute',
          width: inner,
          height: inner,
          borderRadius: inner / 2,
          backgroundColor: '#EEF2FF',
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        <Text style={{ fontSize: size > 56 ? 18 : 14, fontWeight: '800', color: stops[1] }}>
          {score}
        </Text>
      </View>
    </View>
  );
};
