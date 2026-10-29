import React from 'react';
import { View, ViewStyle, KeyboardAvoidingView, Platform, useWindowDimensions } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useTabBarContentPadding } from '@navigation/useTabBarContentPadding';

const TABLET_BREAKPOINT = 768;
const TABLET_MAX_WIDTH = 720;

interface ScreenProps {
  children: React.ReactNode;
  scrollable?: boolean;
  keyboardAvoiding?: boolean;
  className?: string;
  style?: ViewStyle;
}

export const Screen = ({
  children,
  scrollable = false,
  keyboardAvoiding = false,
  className = '',
  style,
}: ScreenProps) => {
  const tabBarPadding = useTabBarContentPadding();
  const { width } = useWindowDimensions();
  const isTablet = width >= TABLET_BREAKPOINT;

  const content = (
    <View className={`flex-1 ${isTablet ? 'self-center w-full' : ''}`} style={isTablet ? { maxWidth: TABLET_MAX_WIDTH } : undefined}>
      {children}
    </View>
  );

  const inner = scrollable ? (
    <AppScrollList
      style={{ flex: 1 }}
      contentContainerStyle={{ flexGrow: 1, paddingBottom: tabBarPadding }}
      showsVerticalScrollIndicator={false}
      keyboardShouldPersistTaps="handled">
      {content}
    </AppScrollList>
  ) : (
    <View className={`flex-1 ${className}`} style={[{ paddingBottom: tabBarPadding }, style]}>
      {content}
    </View>
  );

  if (keyboardAvoiding) {
    return (
      <SafeAreaView className={`flex-1 bg-white dark:bg-zinc-950 ${isTablet ? 'items-center' : ''}`}>
        <KeyboardAvoidingView
          className="flex-1"
          style={isTablet ? { maxWidth: TABLET_MAX_WIDTH, width: '100%' } as any : undefined}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          {inner}
        </KeyboardAvoidingView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className={`flex-1 bg-white dark:bg-zinc-950 ${className} ${isTablet ? 'items-center' : ''}`} style={style}>
      {inner}
    </SafeAreaView>
  );
};
