import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text, Switch } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import { AppScrollList } from '@components/AppScrollList';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { AuthGate } from '@components/AuthGate/AuthGate';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { useGlobalStore } from '@store/useGlobalStore';
import { RootStackNavigationProp } from '@navigation/types';
import { isBiometricAvailable, promptBiometric } from '@services/biometrics';
import { t } from '@i18n/index';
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
  const themeOverride = useGlobalStore(state => state.themeOverride);
  const setThemeOverride = useGlobalStore(state => state.setThemeOverride);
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
    let cancelled = false;
    isBiometricAvailable().then(available => {
      if (!cancelled) setBiometricAvailable(available);
    });
    return () => {
      cancelled = true;
    };
  }, [setBiometricAvailable]);

  const handleBiometricToggle = async (value: boolean) => {
    if (value) {
      // A real OS prompt — enabling without a successful authentication does nothing.
      const ok = await promptBiometric('Enable biometric lock for PulseIQ');
      if (ok) await setBiometricEnabled(true);
    } else {
      await setBiometricEnabled(false);
    }
  };

  const currentTheme: ThemeOption = themeOverride ?? 'system';

  const handleThemeChange = (option: ThemeOption) => {
    setThemeOverride(option === 'system' ? null : option);
  };

  const themeOptions: { key: ThemeOption; label: string; icon: string }[] = [
    { key: 'light', label: t('settings.light'), icon: 'sunny-outline' },
    { key: 'dark', label: t('settings.dark'), icon: 'moon-outline' },
    { key: 'system', label: t('settings.auto'), icon: 'phone-portrait-outline' },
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
            {t('settings.appearance')}
          </Text>
          <Card className="p-0 overflow-hidden">
            <View className={`px-4 py-4 gap-3 ${SEPARATOR}`}>
              <View className="flex-row items-center gap-2 mb-1">
                <Ionicons name="color-palette-outline" size={16} color="#A1A1AA" />
                <Text className="text-sm font-medium text-zinc-800 dark:text-zinc-200">{t('settings.theme')}</Text>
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
            {t('settings.preferences')}
          </Text>
          <Card className="p-0 overflow-hidden">
            {[
              { icon: 'notifications-outline', label: t('settings.pushNotifications'), value: notifications, onToggle: handleNotificationToggle },
              { icon: 'bar-chart-outline', label: t('settings.usageAnalytics'), value: analytics, onToggle: setAnalytics },
              ...(biometricAvailable
                ? [{ icon: 'finger-print-outline', label: t('settings.biometricAuth'), value: biometricEnabled, onToggle: handleBiometricToggle }]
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
            {t('settings.legal')}
          </Text>
          <Card className="p-0 overflow-hidden">
            {[
              { label: t('settings.terms'), screen: 'TermsOfService' },
              { label: t('settings.privacy'), screen: 'PrivacyPolicy' },
              { label: t('settings.licenses'), screen: 'Licenses' },
            ].map((item, i, arr) => (
              <PressableScale
                key={item.label}
                onPress={() => navigation.navigate(item.screen as any)}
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
          {t('settings.version', { version: '1.0.0' })}
        </Text>
      </AppScrollList>
    </SafeAreaView>
    </AuthGate>
  );
};
