import React from 'react';
import { useColorScheme } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { lightHaptic } from '@utils/haptics';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { MainTabParamList } from './types';
import { TAB_SCREENS } from './tabScreens';

const Tab = createBottomTabNavigator<MainTabParamList>();

type TabIconProps = { name: string; focused: boolean; size: number };

const TabIcon = ({ name, focused, size, accessibilityLabel }: TabIconProps & { accessibilityLabel?: string }) => (
  <Ionicons
    name={focused ? name : `${name}-outline`}
    size={size}
    color={focused ? '#6366F1' : '#A1A1AA'}
    accessibilityLabel={accessibilityLabel}
  />
);

export const AndroidTabNavigator = () => {
  const scheme = useColorScheme();
  const isDark = scheme === 'dark';

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarShowLabel: true,
        tabBarActiveTintColor: '#6366F1',
        tabBarInactiveTintColor: '#A1A1AA',
        tabBarLabelStyle: { fontSize: 11, fontWeight: '500', marginBottom: 2 },
        tabBarStyle: {
          backgroundColor: isDark ? '#18181B' : '#FFFFFF',
          borderTopColor: isDark ? '#27272A' : '#F4F4F5',
          borderTopWidth: 1,
          paddingTop: 4,
          height: 60,
        },
      }}>
      {TAB_SCREENS.map(tab => (
        <Tab.Screen
          key={tab.name}
          name={tab.name}
          component={tab.component}
          listeners={{ tabPress: () => lightHaptic() }}
          options={{
            tabBarLabel: tab.label,
            tabBarAccessibilityLabel: `${tab.label} tab`,
            tabBarIcon: ({ focused, size }) => (
              <TabIcon name={tab.ionicon} focused={focused} size={size} accessibilityLabel={`${tab.label} icon`} />
            ),
          }}
        />
      ))}
    </Tab.Navigator>
  );
};
