import React, { useState } from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, Text, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { AppScrollList } from '@components/AppScrollList';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Button } from '@components/Button';
import { Input } from '@components/Input';
import { SignupScreenProps } from '@navigation/types';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { isValidEmail, isValidName, isValidPassword } from '@utils/validators';
import { t } from '@i18n/index';

export const SignupScreen = ({ navigation }: SignupScreenProps) => {
  const signup = useAuthStore(state => state.signup);
  const authError = useAuthStore(state => state.error);
  const loading = useAuthStore(state => state.isLoading);
  const [form, setForm] = useState({ name: '', email: '', password: '' });
  const [errors, setErrors] = useState<Partial<typeof form>>({});

  const set = (key: keyof typeof form) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }));

  const validate = () => {
    const next: Partial<typeof form> = {};
    if (!isValidName(form.name)) next.name = t('auth.invalidName');
    if (!isValidEmail(form.email)) next.email = t('auth.invalidEmail');
    if (!isValidPassword(form.password)) next.password = t('auth.invalidPassword');
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSignup = async () => {
    if (!validate()) return;
    try {
      await signup(form.name, form.email, form.password);
      navigation.getParent()?.goBack();
    } catch (error) {
      Alert.alert(t('auth.signupFailed'), String(error ?? 'Something went wrong. Please try again.'));
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-zinc-950">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <PressableScale
          onPress={() => navigation.getParent()?.goBack()}
          className="self-end px-5 pt-5 pb-2"
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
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
              <Ionicons name="flash-outline" size={22} color="#6366F1" />
            </View>
            <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-1">{t('auth.createAccount')}</Text>
            <Text className="text-sm text-zinc-500 dark:text-zinc-400">{t('auth.signupSubtitle')}</Text>
          </View>

          <View className="gap-4">
            <Input
              label={t('auth.fullName')}
              placeholder="Your name"
              leftIcon="person-outline"
              value={form.name}
              onChangeText={set('name')}
              error={errors.name}
              autoComplete="name"
            />
            <Input
              label={t('auth.email')}
              placeholder="you@example.com"
              keyboardType="email-address"
              leftIcon="mail-outline"
              value={form.email}
              onChangeText={set('email')}
              error={errors.email}
              autoComplete="email"
              autoCapitalize="none"
            />
            <Input
              label={t('auth.password')}
              placeholder="Min. 8 characters"
              leftIcon="lock-closed-outline"
              value={form.password}
              onChangeText={set('password')}
              error={errors.password}
              secureTextEntry
            />
          </View>

          <Button title="Create Account" fullWidth size="lg" loading={loading} onPress={handleSignup} className="mt-8" />
          {authError ? <Text className="text-sm text-red-500 mt-3">{authError}</Text> : null}

          <Text className="text-xs text-zinc-500 dark:text-zinc-400 text-center mt-4 mb-4">
            By signing up, you agree to our{' '}
            <Text className="text-primary-500">Terms of Service</Text> and{' '}
            <Text className="text-primary-500">Privacy Policy</Text>
          </Text>
        </AppScrollList>

        <View className="flex-row justify-center items-center pb-8 gap-1">
          <Text className="text-sm text-zinc-500 dark:text-zinc-400">{t('auth.hasAccount')}</Text>
          <PressableScale onPress={() => navigation.navigate('Login')}>
            <Text className="text-sm font-semibold text-primary-500"> {t('auth.signIn')}</Text>
          </PressableScale>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
