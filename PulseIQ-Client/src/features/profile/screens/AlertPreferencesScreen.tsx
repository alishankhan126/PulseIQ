import React from 'react';
import { View, Text, Switch, Alert } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { AuthGate } from '@components/AuthGate/AuthGate';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { RootStackNavigationProp } from '@navigation/types';
import { AlertPreferences } from '@/types/index';

const ALERT_OPTIONS: { key: keyof AlertPreferences; icon: string; label: string; description: string }[] = [
  { key: 'earnings', icon: 'analytics-outline', label: 'Earnings Reports', description: 'Get notified when companies report earnings' },
  { key: 'ipos', icon: 'rocket-outline', label: 'IPO Launches', description: 'Get notified about new public offerings' },
  { key: 'leadership', icon: 'people-outline', label: 'Leadership Changes', description: 'Get notified about CEO and executive changes' },
  { key: 'dividends', icon: 'cash-outline', label: 'Dividends', description: 'Get notified about dividend announcements' },
  { key: 'sentiment', icon: 'pulse-outline', label: 'Sentiment Shifts', description: 'Get notified about major sentiment changes' },
];

export const AlertPreferencesScreen = () => {
  const navigation = useNavigation<RootStackNavigationProp>();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const alertPreferences = useAuthStore(state => state.user?.alertPreferences);
  const updateAlertPreferences = useAuthStore(state => state.updateAlertPreferences);
  const tabBarPadding = useTabBarContentPadding();

  const handleToggle = async (key: keyof AlertPreferences) => {
    try {
      await updateAlertPreferences({ [key]: !alertPreferences?.[key] });
    } catch (error) {
      Alert.alert('Alerts', String(error ?? 'Could not save your alert preferences. Please try again.'));
    }
  };

  const SEPARATOR = 'border-b border-zinc-100 dark:border-zinc-800';

  return (
    <AuthGate
      isAuthenticated={isAuthenticated}
      onSignInPress={() => navigation.navigate('Auth', { screen: 'Login' })}
      title="Sign in to manage alerts"
      subtitle="Customize your alert preferences after signing in."
    >
      <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
        <AppScrollList
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: tabBarPadding }}>
          <View className="gap-2">
            <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase px-1">
              Alert Types
            </Text>
            <Card className="p-0 overflow-hidden">
              {ALERT_OPTIONS.map((item, i) => (
                <View
                  key={item.key}
                  className={`flex-row items-center gap-3 px-4 py-3.5 ${i < ALERT_OPTIONS.length - 1 ? SEPARATOR : ''}`}>
                  <View className="w-8 h-8 rounded-xl bg-zinc-50 dark:bg-zinc-800 items-center justify-center">
                    <Ionicons name={item.icon} size={16} color="#71717A" />
                  </View>
                  <View className="flex-1">
                    <Text className="text-sm text-zinc-800 dark:text-zinc-200">{item.label}</Text>
                    <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{item.description}</Text>
                  </View>
                  <Switch
                    value={alertPreferences?.[item.key] ?? false}
                    onValueChange={() => handleToggle(item.key)}
                    trackColor={{ false: '#E4E4E7', true: '#818CF8' }}
                    thumbColor="#fff"
                  />
                </View>
              ))}
            </Card>
          </View>

          <Text className="text-xs text-zinc-500 dark:text-zinc-400 text-center leading-relaxed px-4">
            These preferences are saved to your account and decide which market events are relevant to
            you. Push notification delivery is not available in this build.
          </Text>
        </AppScrollList>
      </SafeAreaView>
    </AuthGate>
  );
};
