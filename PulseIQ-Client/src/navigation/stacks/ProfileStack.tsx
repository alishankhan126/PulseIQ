import React from 'react';
import { useColorScheme } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { ProfileStackParamList } from '@navigation/types';
import { ProfileScreen } from '@features/profile/screens/ProfileScreen';
import { SettingsScreen } from '@features/profile/screens/SettingsScreen';
import { EditProfileScreen } from '@features/profile/screens/EditProfileScreen';
import { AlertPreferencesScreen } from '@features/profile/screens/AlertPreferencesScreen';
import { PrivacyPolicyScreen } from '@features/profile/screens/PrivacyPolicyScreen';
import { TermsOfServiceScreen } from '@features/profile/screens/TermsOfServiceScreen';
import { LicensesScreen } from '@features/profile/screens/LicensesScreen';
import { springScreenOptions } from '@navigation/animations';

const Stack = createNativeStackNavigator<ProfileStackParamList>();

export const ProfileStack = () => {
  const isDark = useColorScheme() === 'dark';

  return (
    <Stack.Navigator
      screenOptions={{
        ...springScreenOptions,
        headerStyle: { backgroundColor: isDark ? '#18181B' : '#FFFFFF' },
        headerTintColor: isDark ? '#FAFAFA' : '#09090B',
        headerShadowVisible: false,
        headerBackTitle: '',
      }}>
      <Stack.Screen name="Profile" component={ProfileScreen} options={{ headerShown: false }} />
      <Stack.Screen name="Settings" component={SettingsScreen} options={{ title: 'Settings' }} />
      <Stack.Screen name="EditProfile" component={EditProfileScreen} options={{ title: 'Edit Profile' }} />
      <Stack.Screen name="AlertPreferences" component={AlertPreferencesScreen} options={{ title: 'Alert Preferences' }} />
      <Stack.Screen name="PrivacyPolicy" component={PrivacyPolicyScreen} options={{ title: 'Privacy Policy' }} />
      <Stack.Screen name="TermsOfService" component={TermsOfServiceScreen} options={{ title: 'Terms of Service' }} />
      <Stack.Screen name="Licenses" component={LicensesScreen} options={{ title: 'Open Source Licenses' }} />
    </Stack.Navigator>
  );
};
