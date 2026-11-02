import React from 'react';
import { View, Text } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppScrollList } from '@components/AppScrollList';
import { Card } from '@components/Card';

interface LicenseEntry {
  name: string;
  license: string;
}

const APP_DEPENDENCIES: LicenseEntry[] = [
  { name: 'React', license: 'MIT' },
  { name: 'React Native', license: 'MIT' },
  { name: 'React Navigation', license: 'MIT' },
  { name: 'Zustand', license: 'MIT' },
  { name: 'NativeWind', license: 'MIT' },
  { name: 'FlashList (@shopify)', license: 'MIT' },
  { name: 'React Native Reanimated', license: 'MIT' },
  { name: 'React Native SVG', license: 'MIT' },
  { name: 'React Native Vector Icons', license: 'MIT' },
  { name: 'React Native NetInfo', license: 'MIT' },
  { name: 'Async Storage', license: 'MIT' },
  { name: 'React Native Encrypted Storage', license: 'MIT' },
  { name: 'react-native-biometrics', license: 'MIT' },
  { name: 'Notifee', license: 'Apache-2.0' },
];

const SERVER_DEPENDENCIES: LicenseEntry[] = [
  { name: 'Express', license: 'MIT' },
  { name: 'sql.js (SQLite compiled to WASM)', license: 'MIT' },
  { name: 'jsonwebtoken', license: 'MIT' },
  { name: 'bcryptjs', license: 'MIT' },
  { name: 'Helmet', license: 'MIT' },
  { name: 'express-rate-limit', license: 'MIT' },
  { name: 'CORS', license: 'MIT' },
];

const DependencySection = ({ title, items }: { title: string; items: LicenseEntry[] }) => (
  <View className="gap-2">
    <Text className="text-xs font-semibold tracking-widest text-zinc-500 dark:text-zinc-400 uppercase px-1">
      {title}
    </Text>
    <Card className="p-0 overflow-hidden">
      {items.map((item, index) => (
        <View
          key={item.name}
          className={`flex-row items-center justify-between px-4 py-3.5 ${
            index < items.length - 1 ? 'border-b border-zinc-100 dark:border-zinc-800' : ''
          }`}>
          <Text className="text-sm text-zinc-800 dark:text-zinc-200 flex-1 mr-3" numberOfLines={1}>
            {item.name}
          </Text>
          <Text className="text-xs font-medium text-zinc-500 dark:text-zinc-400">{item.license}</Text>
        </View>
      ))}
    </Card>
  </View>
);

/**
 * Replaces the old no-op Settings row with a real list of the open-source
 * packages PulseIQ ships, and their licenses.
 */
export const LicensesScreen = () => {
  return (
    <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['bottom']}>
      <AppScrollList
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ padding: 20, gap: 20, paddingBottom: 32 }}>
        <DependencySection title="App dependencies" items={APP_DEPENDENCIES} />
        <DependencySection title="Server dependencies" items={SERVER_DEPENDENCIES} />
        <Text className="text-xs text-zinc-500 dark:text-zinc-400 text-center">
          PulseIQ is built with open-source software. Thank you to all the maintainers.
        </Text>
      </AppScrollList>
    </SafeAreaView>
  );
};
