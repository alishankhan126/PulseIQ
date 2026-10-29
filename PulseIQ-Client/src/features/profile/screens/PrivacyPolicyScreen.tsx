import React from 'react';
import { View, Text } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';

export const PrivacyPolicyScreen = () => (
  <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
    <AppScrollList contentContainerStyle={{ padding: 20, gap: 16 }}>
      <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Privacy Policy</Text>
      <Text className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
        Last updated: July 20, 2026
      </Text>

      <Section title="1. Information We Collect">
        PulseIQ collects information you provide when creating an account, including your name, email
        address, and stock watchlist preferences. We also collect anonymous usage data to improve the
        app experience.
      </Section>

      <Section title="2. How We Use Your Information">
        Your information is used to provide and improve our financial event tracking and sentiment
        analysis services. We do not sell your personal data to third parties.
      </Section>

      <Section title="3. Data Storage">
        Your data is stored securely using encryption at rest and in transit. Authentication tokens
        are stored in encrypted device storage. Cache data is stored locally on your device.
      </Section>

      <Section title="4. Third-Party Services">
        PulseIQ may integrate with third-party analytics services to help us understand app usage
        patterns. These services are contractually prohibited from using your data for any other purpose.
      </Section>

      <Section title="5. Your Rights">
        You may request access to, correction of, or deletion of your personal data at any time by
        contacting us through the app settings.
      </Section>

      <Section title="6. Contact">
        For privacy-related inquiries, please contact us through the app settings.
      </Section>
    </AppScrollList>
  </SafeAreaView>
);

const Section = ({ title, children }: { title: string; children: React.ReactNode }) => (
  <View className="gap-2">
    <Text className="text-base font-bold text-zinc-800 dark:text-zinc-200">{title}</Text>
    <Text className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">{children}</Text>
  </View>
);
