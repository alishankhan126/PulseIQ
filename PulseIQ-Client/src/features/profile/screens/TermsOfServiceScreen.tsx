import React from 'react';
import { View, Text } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';

export const TermsOfServiceScreen = () => (
  <SafeAreaView className="flex-1 bg-zinc-50 dark:bg-zinc-950" edges={['top']}>
    <AppScrollList contentContainerStyle={{ padding: 20, gap: 16 }}>
      <Text className="text-xl font-bold text-zinc-900 dark:text-zinc-50">Terms of Service</Text>
      <Text className="text-sm text-zinc-600 dark:text-zinc-400 leading-relaxed">
        Last updated: July 20, 2026
      </Text>

      <Section title="1. Acceptance of Terms">
        By using PulseIQ, you agree to these Terms of Service. If you do not agree, please do not
        use the application.
      </Section>

      <Section title="2. Description of Service">
        PulseIQ provides financial event tracking, sentiment analysis, and market data aggregation
        tools for informational purposes only. It is not a financial advisory service.
      </Section>

      <Section title="3. User Responsibilities">
        You are responsible for maintaining the confidentiality of your account credentials. You
        agree not to use the service for any unlawful purpose or in violation of any applicable
        laws or regulations.
      </Section>

      <Section title="4. Disclaimer">
        PulseIQ provides data for informational purposes only. We make no representations or
        warranties regarding the accuracy, completeness, or timeliness of any data provided.
        Financial decisions should not be made solely based on PulseIQ data.
      </Section>

      <Section title="5. Limitation of Liability">
        PulseIQ shall not be liable for any indirect, incidental, special, consequential, or
        punitive damages arising from your use of the application.
      </Section>

      <Section title="6. Changes to Terms">
        We reserve the right to modify these terms at any time. Users will be notified of
        material changes through the application.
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
