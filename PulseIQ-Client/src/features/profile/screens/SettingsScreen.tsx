import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text, Switch, Appearance, Alert } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import { AppScrollList } from '@components/AppScrollList';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { AuthGate } from '@components/AuthGate/AuthGate';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { RootStackNavigationProp } from '@navigation/types';
import {
  requestNotificationPermission,
  getNotificationSettings,
  updateNotificationSettings,
} from '@services/notifications';

type ThemeOption = 'light' | 'dark' | 'system';

export const SettingsScreen = () => {
  const navigation = useNavigation<RootStackNavigationProp>();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const biometricEnabled = useAuthStore(state => state.biometricEnabled);
  const biometricAvailable = useAuthStore(state => state.biometricAvailable);
  const setBiometricEnabled = useAuthStore(state => state.setBiometricEnabled);
  const setBiometricAvailable = useAuthStore(state => state.setBiometricAvailable);
  const tabBarPadding = useTabBarContentPadding();
  const [notifications, setNotifications] = React.useState(true);
  const [analytics, setAnalytics] = React.useState(true);

  React.useEffect(() => {
    getNotificationSettings().then(s => setNotifications(s.earnings || s.price || s.news));
  }, []);

  const handleNotificationToggle = async (value: boolean) => {
    if (value) {
      const permitted = await requestNotificationPermission();
      if (!permitted) return;
    }
    setNotifications(value);
    await updateNotificationSettings({ earnings: value, price: value, news: value });
  };

  React.useEffect(() => {
    const checkBiometrics = async () => {
      try {
        if (typeof globalThis !== 'undefined' && (globalThis as any).__TEST__) return;
        const { Platform } = require('react-native');
        if (Platform.OS === 'ios' || Platform.OS === 'android') {
          setBiometricAvailable(true);
        }
      } catch {
        setBiometricAvailable(false);
      }
    };
    checkBiometrics();
  }, [setBiometricAvailable]);

  const handleBiometricToggle = async (value: boolean) => {
    if (value) {
      Alert.alert(
        'Enable Biometric Auth',
        'Use Face ID / fingerprint to quickly sign in to PulseIQ.',
        [
          { text: 'Cancel', style: 'cancel', onPress: () => {} },
          {
            text: 'Enable',
            onPress: () => setBiometricEnabled(true),
          },
        ],
      );
    } else {
      await setBiometricEnabled(false);
    }
  };

  const currentTheme: ThemeOption =
    Appearance.getColorScheme() === 'dark' ? 'dark' : 'light';

  const handleThemeChange = (option: ThemeOption) => {
    if (option === 'system') {
      return;
    }
    Appearance.setColorScheme(option);
  };

  const themeOptions: { key: ThemeOption; label: string; icon: string }[] = [
    { key: 'light', label: 'Light', icon: 'sunny-outline' },
    { key: 'dark', label: 'Dark', icon: 'moon-outline' },
    { key: 'system', label: 'Auto', icon: 'phone-portrait-outline' },
  ];

  const SEPARATOR = 'border-b border-zinc-100 dark:border-zinc-800';

  return (
    <AuthGate
      isAuthenticated={isAuthenticated}
      onSignInPress={() => navigation.navigate('Auth', { screen: 'Login' })}
      title="Sign in to manage settings"
      subtitle="Customize your PulseIQ experience after signing in."
    >
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
      <AppScrollList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: tabBarPadding }}>

        <View className="gap-2">
          <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase px-1">
            Appearance
          </Text>
          <Card className="p-0 overflow-hidden">
            <View className={`px-4 py-4 gap-3 ${SEPARATOR}`}>
              <View className="flex-row items-center gap-2 mb-1">
                <Ionicons name="color-palette-outline" size={16} color="#A1A1AA" />
                <Text className="text-sm font-medium text-zinc-800 dark:text-zinc-200">Theme</Text>
              </View>
              <View className="flex-row gap-2">
                {themeOptions.map(opt => {
                  const active = currentTheme === opt.key;
                  return (
                    <PressableScale
                      key={opt.key}
                      onPress={() => handleThemeChange(opt.key)}
                      className={`flex-1 py-2.5 rounded-xl border items-center gap-1.5 ${
                        active
                          ? 'bg-primary-500 border-primary-500'
                          : 'bg-white dark:bg-zinc-800 border-zinc-200 dark:border-zinc-700'
                      }`}>
                      <Ionicons name={opt.icon} size={18} color={active ? '#fff' : '#A1A1AA'} />
                      <Text className={`text-xs font-semibold ${active ? 'text-white' : 'text-zinc-500 dark:text-zinc-400'}`}>
                        {opt.label}
                      </Text>
                    </PressableScale>
                  );
                })}
              </View>
            </View>
          </Card>
        </View>

        <View className="gap-2">
          <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase px-1">
            Preferences
          </Text>
          <Card className="p-0 overflow-hidden">
            {[
              { icon: 'notifications-outline', label: 'Push Notifications', value: notifications, onToggle: handleNotificationToggle },
              { icon: 'bar-chart-outline', label: 'Usage Analytics', value: analytics, onToggle: setAnalytics },
              ...(biometricAvailable
                ? [{ icon: 'finger-print-outline', label: 'Biometric Auth', value: biometricEnabled, onToggle: handleBiometricToggle }]
                : []),
            ].map((item, i, arr) => (
              <View
                key={item.label}
                className={`flex-row items-center gap-3 px-4 py-3.5 ${i < arr.length - 1 ? SEPARATOR : ''}`}>
                <View className="w-8 h-8 rounded-xl bg-zinc-50 dark:bg-zinc-800 items-center justify-center">
                  <Ionicons name={item.icon} size={16} color="#71717A" />
                </View>
                <Text className="text-sm text-zinc-800 dark:text-zinc-200 flex-1">{item.label}</Text>
                <Switch
                  value={item.value}
                  onValueChange={item.onToggle}
                  trackColor={{ false: '#E4E4E7', true: '#818CF8' }}
                  thumbColor="#fff"
                />
              </View>
            ))}
          </Card>
        </View>

        <View className="gap-2">
          <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase px-1">
            Legal
          </Text>
          <Card className="p-0 overflow-hidden">
            {[
              { label: 'Terms of Service', screen: 'TermsOfService' },
              { label: 'Privacy Policy', screen: 'PrivacyPolicy' },
              { label: 'Open Source Licenses', screen: null },
            ].map((item, i, arr) => (
              <PressableScale
                key={item.label}
                onPress={() => item.screen ? navigation.navigate(item.screen as any) : undefined}
                className={`flex-row items-center justify-between px-4 py-3.5 ${
                  i < arr.length - 1 ? SEPARATOR : ''
                }`}>
                <Text className="text-sm text-zinc-800 dark:text-zinc-200">{item.label}</Text>
                <Ionicons name="chevron-forward" size={14} color="#D4D4D8" />
              </PressableScale>
            ))}
          </Card>
        </View>

        <Text className="text-xs text-zinc-500 dark:text-zinc-400 text-center">
          PulseIQ v1.0.0
        </Text>
      </AppScrollList>
    </SafeAreaView>
    </AuthGate>
  );
};
