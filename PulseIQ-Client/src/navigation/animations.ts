import { Platform } from 'react-native';
import type { NativeStackNavigationOptions } from '@react-navigation/native-stack';

export const springScreenOptions: NativeStackNavigationOptions = Platform.OS === 'ios' ? {
  animation: 'slide_from_right',
  animationDuration: 350,
} : {
  animation: 'slide_from_right',
};
