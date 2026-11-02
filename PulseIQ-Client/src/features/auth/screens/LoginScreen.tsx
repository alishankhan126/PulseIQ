import React, { useState } from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Button } from '@components/Button';
import { Input } from '@components/Input';
import { LoginScreenProps } from '@navigation/types';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { isValidEmail, isValidPassword } from '@utils/validators';
import { t } from '@i18n/index';

export const LoginScreen = ({ navigation }: LoginScreenProps) => {
  const login = useAuthStore(state => state.login);
  const authError = useAuthStore(state => state.error);
  const loading = useAuthStore(state => state.isLoading);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});

  const validate = () => {
    const next: typeof errors = {};
    if (!isValidEmail(email)) next.email = t('auth.invalidEmail');
    if (!isValidPassword(password)) next.password = t('auth.invalidPassword');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleLogin = async () => {
    if (!validate()) return;
    try {
      await login(email, password);
      navigation.getParent()?.goBack();
    } catch (error) {
      Alert.alert(t('auth.loginFailed'), String(error ?? 'Invalid credentials. Please try again.'));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-zinc-950">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <PressableScale
          onPress={() => navigation.getParent()?.goBack()}
          className="self-end px-5 pt-5 pb-2"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
          accessibilityRole="button"
          accessibilityLabel="Close">
          <View className="w-8 h-8 rounded-full bg-zinc-100 dark:bg-zinc-800 items-center justify-center">
            <Ionicons name="close" size={16} color="#71717A" />
          </View>
        </PressableScale>

        <AppScrollList
          style={{ flex: 1 }}
          contentContainerStyle={{ paddingHorizontal: 24 }}
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled">
          <View className="pt-4 pb-8">
            <View className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-indigo-950 items-center justify-center mb-5">
              <Ionicons name="person-outline" size={22} color="#6366F1" />
            </View>
            <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-1">{t('auth.welcomeBack')}</Text>
            <Text className="text-sm text-zinc-500 dark:text-zinc-400">{t('auth.signInSubtitle')}</Text>
          </View>

          <View className="gap-4">
            <Input
              label={t('auth.email')}
              placeholder="you@example.com"
              keyboardType="email-address"
              leftIcon="mail-outline"
              value={email}
              onChangeText={setEmail}
              error={errors.email}
              autoComplete="email"
              autoCapitalize="none"
            />
            <Input
              label={t('auth.password')}
              placeholder="••••••••"
              leftIcon="lock-closed-outline"
              value={password}
              onChangeText={setPassword}
              error={errors.password}
              secureTextEntry
            />
            <PressableScale className="self-end" onPress={() => navigation.navigate('ForgotPassword')} accessibilityRole="link" accessibilityLabel={t('auth.forgotPassword')}>
              <Text className="text-sm text-primary-500 font-medium">{t('auth.forgotPassword')}</Text>
            </PressableScale>
          </View>

          <Button title={t('auth.signIn')} fullWidth size="lg" loading={loading} onPress={handleLogin} className="mt-8" />
          {authError ? <Text className="text-sm text-red-500 mt-3">{authError}</Text> : null}
        </AppScrollList>

        <View className="flex-row justify-center items-center pb-8 gap-1">
          <Text className="text-sm text-zinc-500 dark:text-zinc-400">{t('auth.noAccount')}</Text>
          <PressableScale onPress={() => navigation.navigate('Signup')} accessibilityRole="link" accessibilityLabel={t('auth.signUp')}>
            <Text className="text-sm font-semibold text-primary-500"> {t('auth.signUp')}</Text>
          </PressableScale>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
