import React from 'react';
import { createNativeBottomTabNavigator } from '@react-navigation/bottom-tabs/unstable';
import { BottomTabBarHeightContext } from '@react-navigation/bottom-tabs';
import { MainTabParamList } from './types';
import { TAB_SCREENS } from './tabScreens';
import { TAB_BAR_HEIGHT_FALLBACK } from './useTabBarContentPadding';

const Tab = createNativeBottomTabNavigator<MainTabParamList>();

export const IOSTabNavigator = () => (
  <BottomTabBarHeightContext.Provider value={TAB_BAR_HEIGHT_FALLBACK}>
  <Tab.Navigator
    screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: '#6366F1',
      tabBarInactiveTintColor: '#A1A1AA',
      tabBarLabelStyle: { fontSize: 11, fontWeight: '500' },
    }}>
    {TAB_SCREENS.map(tab => (
      <Tab.Screen
        key={tab.name}
        name={tab.name}
        component={tab.component}
        options={{
          tabBarLabel: tab.label,
          tabBarIcon: ({ focused }) => ({
            type: 'sfSymbol',
            name: focused ? (tab.sfSymbolFocused as any) : (tab.sfSymbol as any),
          }),
        }}
      />
    ))}
  </Tab.Navigator>
  </BottomTabBarHeightContext.Provider>
);
