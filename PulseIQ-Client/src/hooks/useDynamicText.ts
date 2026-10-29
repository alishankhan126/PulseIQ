import { PixelRatio } from 'react-native';

const BASE_SCALE = 1;
const MAX_SCALE = 1.3;

export function useAdjustedFontSize(baseSize: number): number {
  const fontScale = Math.min(PixelRatio.getFontScale(), MAX_SCALE);
  return Math.round(baseSize * (fontScale / BASE_SCALE));
}

export function getAdjustedFontSize(baseSize: number): number {
  const fontScale = Math.min(PixelRatio.getFontScale(), MAX_SCALE);
  return Math.round(baseSize * (fontScale / BASE_SCALE));
}
