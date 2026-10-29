import React from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Card } from '@components/Card';
import { Button } from '@components/Button';
import { ProfileScreenProps } from '@navigation/types';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { formatInitials, formatDate } from '@utils/formatters';
import { getRecentEventIds } from '@utils/recentViews';
import { AlertPreferences } from '@/types/index';

const countEnabledAlertPreferences = (preferences?: AlertPreferences): number =>
  preferences ? Object.values(preferences).filter(Boolean).length : 0;

const GUEST_BENEFITS = [
  { icon: 'bookmark-outline', label: 'Save events to your watchlist' },
  { icon: 'notifications-outline', label: 'Get alerts for earnings & IPOs' },
  { icon: 'pie-chart-outline', label: 'Track portfolio sentiment' },
  { icon: 'trending-up-outline', label: 'Access historical analytics' },
];

const GuestProfile = ({
  onLogin,
  onSignup,
  tabBarPadding,
}: {
  onLogin: () => void;
  onSignup: () => void;
  tabBarPadding: number;
}) => (
  <AppScrollList
    style={{ flex: 1 }}
    contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: tabBarPadding }}
    showsVerticalScrollIndicator={false}>
    <View className="items-center py-10 gap-3">
      <View className="w-20 h-20 rounded-full bg-zinc-100 dark:bg-zinc-800 items-center justify-center">
        <Ionicons name="person-outline" size={36} color="#A1A1AA" />
      </View>
      <Text className="text-lg font-bold text-zinc-900 dark:text-zinc-50">Join PulseIQ</Text>
      <Text className="text-sm text-zinc-500 dark:text-zinc-400 text-center leading-relaxed">
        Sign in to unlock personalized watchlists, event alerts, and portfolio tracking.
      </Text>
    </View>

    <Card className="gap-3 mb-6">
      {GUEST_BENEFITS.map(item => (
        <View key={item.label} className="flex-row items-center gap-3">
          <View className="w-8 h-8 rounded-xl bg-primary-50 dark:bg-indigo-950 items-center justify-center">
            <Ionicons name={item.icon} size={16} color="#6366F1" />
          </View>
          <Text className="text-sm text-zinc-700 dark:text-zinc-300 flex-1">{item.label}</Text>
        </View>
      ))}
    </Card>

    <View className="gap-3 mb-6">
      <Button title="Sign In" fullWidth size="lg" onPress={onLogin} />
      <Button title="Create Account" fullWidth size="lg" variant="secondary" onPress={onSignup} />
    </View>

    <Text className="text-xs text-zinc-500 dark:text-zinc-400 text-center mb-8">
      You can still explore all public market data without an account.
    </Text>
  </AppScrollList>
);

type MenuItem = { icon: string; label: string; onPress: () => void; danger?: boolean };

const AuthenticatedProfile = ({
  navigation,
  tabBarPadding,
}: {
  navigation: ProfileScreenProps['navigation'];
  tabBarPadding: number;
}) => {
  const user = useAuthStore(state => state.user);
  const logout = useAuthStore(state => state.logout);
  const [viewedCount, setViewedCount] = React.useState(0);

  React.useEffect(() => {
    let cancelled = false;
    getRecentEventIds()
      .then(items => {
        if (!cancelled) setViewedCount(items.length);
      })
      .catch(() => {
        if (!cancelled) setViewedCount(0);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const menuItems: MenuItem[] = [
    { icon: 'create-outline', label: 'Edit Profile', onPress: () => navigation.navigate('EditProfile') },
    { icon: 'settings-outline', label: 'Settings', onPress: () => navigation.navigate('Settings') },
    { icon: 'notifications-outline', label: 'Alert Preferences', onPress: () => navigation.navigate('AlertPreferences') },
  ];

  const stats = [
    { label: 'Watchlist', value: user?.watchlist?.length ?? 0 },
    { label: 'Viewed', value: viewedCount },
    { label: 'Alerts', value: countEnabledAlertPreferences(user?.alertPreferences) },
  ];

  return (
    <AppScrollList
      style={{ flex: 1 }}
      contentContainerStyle={{ paddingHorizontal: 20, paddingBottom: tabBarPadding }}
      showsVerticalScrollIndicator={false}>
      <View className="items-center py-8 gap-2">
        <View className="w-20 h-20 rounded-full bg-primary-500 items-center justify-center">
          <Text className="text-white text-2xl font-bold">{formatInitials(user?.name ?? 'U')}</Text>
        </View>
        <Text className="text-lg font-bold text-zinc-900 dark:text-zinc-50 mt-1">{user?.name}</Text>
        <Text className="text-sm text-zinc-500 dark:text-zinc-400">{user?.email}</Text>
        <View className="flex-row items-center gap-1.5 px-3 py-1 rounded-full bg-primary-50 dark:bg-indigo-950 mt-1">
          <Ionicons name="calendar-outline" size={12} color="#6366F1" />
          <Text className="text-xs font-semibold text-primary-600">
            Member since {formatDate(user?.createdAt ?? '', { month: 'long', year: 'numeric' })}
          </Text>
        </View>
      </View>

      <View className="flex-row gap-3 mb-5">
        {stats.map(stat => (
          <View key={stat.label} className="flex-1 bg-white dark:bg-zinc-900 rounded-xl border border-zinc-100 dark:border-zinc-800 py-3 items-center">
            <Text className="text-xl font-bold text-primary-500">{stat.value}</Text>
            <Text className="text-xs text-zinc-500 dark:text-zinc-400 mt-0.5">{stat.label}</Text>
          </View>
        ))}
      </View>

      <Card className="p-0 overflow-hidden mb-4">
        {menuItems.map((item, i) => (
          <PressableScale
            key={item.label}
            onPress={item.onPress}
            
            className={`flex-row items-center gap-3 px-4 py-3.5 ${
              i < menuItems.length - 1 ? 'border-b border-zinc-100 dark:border-zinc-800' : ''
            }`}>
            <View className="w-8 h-8 rounded-xl bg-zinc-50 dark:bg-zinc-800 items-center justify-center">
              <Ionicons name={item.icon} size={16} color="#71717A" />
            </View>
            <Text className="text-sm text-zinc-800 dark:text-zinc-200 flex-1">{item.label}</Text>
            <Ionicons name="chevron-forward" size={14} color="#D4D4D8" />
          </PressableScale>
        ))}
      </Card>

      <PressableScale
        onPress={logout}
        
        className="flex-row items-center justify-center gap-2 py-3.5 rounded-2xl border border-red-200 dark:border-red-900 bg-red-50 dark:bg-red-950 mb-8">
        <Ionicons name="log-out-outline" size={18} color="#EF4444" />
        <Text className="text-sm font-semibold text-red-500">Sign Out</Text>
      </PressableScale>
    </AppScrollList>
  );
};

export const ProfileScreen = ({ navigation }: ProfileScreenProps) => {
  const tabBarPadding = useTabBarContentPadding();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);

  const navigateToAuth = (screen: 'Login' | 'Signup') => {
    navigation.navigate('Auth', { screen });
  };

  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950">
      <View className="px-5 pt-4 pb-2">
        <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Account</Text>
      </View>
      {isAuthenticated ? (
        <AuthenticatedProfile navigation={navigation} tabBarPadding={tabBarPadding} />
      ) : (
        <GuestProfile
          onLogin={() => navigateToAuth('Login')}
          onSignup={() => navigateToAuth('Signup')}
          tabBarPadding={tabBarPadding}
        />
      )}
    </SafeAreaView>
  );
};
