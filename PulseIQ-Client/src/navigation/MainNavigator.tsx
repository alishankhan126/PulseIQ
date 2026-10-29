import React from 'react';
import { Platform } from 'react-native';
import { IOSTabNavigator } from './IOSTabNavigator';
import { AndroidTabNavigator } from './AndroidTabNavigator';

export const MainNavigator = () =>
  Platform.OS === 'ios' ? <IOSTabNavigator /> : <AndroidTabNavigator />;
