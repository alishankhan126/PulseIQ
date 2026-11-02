import React, { useState } from 'react';
import { View, Text, Alert, KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Ionicons from 'react-native-vector-icons/Ionicons';
import { Button } from '@components/Button';
import { Input } from '@components/Input';
import { ForgotPasswordScreenProps } from '@navigation/types';
import { authService } from '@services/data';
import { isValidEmail, isValidPassword } from '@utils/validators';
import { t } from '@i18n/index';

const CODE_LENGTH = 6;

type Step = 'request' | 'reset';

export const ForgotPasswordScreen = ({ navigation }: ForgotPasswordScreenProps) => {
  const [step, setStep] = useState<Step>('request');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [devCode, setDevCode] = useState<string | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleRequestCode = async () => {
    if (!isValidEmail(email)) {
      setError(t('auth.invalidEmail'));
      return;
    }
    setLoading(true);
    try {
      const res = await authService.requestResetPassword(email);
      setDevCode(res.resetCode ?? null);
      setCode('');
      setPassword('');
      setConfirmPassword('');
      setError('');
      setStep('reset');
    } catch (err) {
      Alert.alert('Request failed', err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!/^\d+$/.test(code) || code.length !== CODE_LENGTH) {
      setError(`Enter the ${CODE_LENGTH}-digit reset code`);
      return;
    }
    if (!isValidPassword(password)) {
      setError(t('auth.invalidPassword'));
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }
    setLoading(true);
    try {
      await authService.resetPassword(email, code, password);
      Alert.alert('Password updated', 'Sign in with your new password.', [
        { text: 'OK', onPress: () => navigation.goBack() },
      ]);
    } catch (err) {
      Alert.alert('Reset failed', err instanceof Error ? err.message : 'Something went wrong');
    } finally {
      setLoading(false);
    }
  };

  const handleBack = () => {
    if (step === 'reset') {
      setStep('request');
      setCode('');
      setPassword('');
      setConfirmPassword('');
      setDevCode(null);
      setError('');
    } else {
      navigation.goBack();
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white dark:bg-zinc-950">
      <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
        <ScrollView contentContainerStyle={{ flexGrow: 1 }} keyboardShouldPersistTaps="handled">
          <View className="flex-1 px-6 pt-8 pb-8">
            <View className="w-12 h-12 rounded-2xl bg-primary-50 dark:bg-indigo-950 items-center justify-center mb-5">
              <Ionicons name={step === 'request' ? 'mail-outline' : 'key-outline'} size={22} color="#6366F1" />
            </View>
            <Text className="text-2xl font-bold text-zinc-900 dark:text-zinc-50 mb-1">
              {step === 'request' ? t('auth.resetPasswordTitle') : t('auth.enterResetCodeTitle')}
            </Text>
            <Text className="text-sm text-zinc-500 dark:text-zinc-400 mb-8">
              {step === 'request'
                ? t('auth.requestCodeSubtitle')
                : `Enter the ${CODE_LENGTH}-digit code we issued for ${email}, then choose a new password.`}
            </Text>

            {step === 'request' ? (
              <Input
                label={t('auth.email')}
                placeholder="you@example.com"
                keyboardType="email-address"
                leftIcon="mail-outline"
                value={email}
                onChangeText={val => { setEmail(val); setError(''); }}
                error={error}
                autoCapitalize="none"
              />
            ) : (
              <View className="gap-4">
                {devCode && (
                  <View className="rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50 dark:bg-indigo-950 px-4 py-3">
                    <Text className="text-xs font-medium text-indigo-700 dark:text-indigo-300 mb-1">
                      Dev build — no email is sent
                    </Text>
                    <Text className="text-xs text-indigo-600 dark:text-indigo-400">
                      Your reset code: <Text className="font-bold">{devCode}</Text>
                    </Text>
                  </View>
                )}

                <Input
                  label={t('auth.resetCodeLabel', { length: CODE_LENGTH })}
                  placeholder="123456"
                  keyboardType="number-pad"
                  leftIcon="shield-checkmark-outline"
                  value={code}
                  onChangeText={val => { setCode(val.replace(/\D/g, '').slice(0, CODE_LENGTH)); setError(''); }}
                  error={error}
                  maxLength={CODE_LENGTH}
                />
                <Input
                  label={t('auth.newPassword')}
                  placeholder="At least 8 characters"
                  leftIcon="lock-closed-outline"
                  secureTextEntry
                  value={password}
                  onChangeText={val => { setPassword(val); setError(''); }}
                  autoCapitalize="none"
                />
                <Input
                  label={t('auth.confirmPassword')}
                  placeholder="Repeat the new password"
                  leftIcon="lock-closed-outline"
                  secureTextEntry
                  value={confirmPassword}
                  onChangeText={val => { setConfirmPassword(val); setError(''); }}
                  autoCapitalize="none"
                />
              </View>
            )}

            <Button
              title={step === 'request' ? t('auth.sendResetCode') : t('auth.resetPasswordButton')}
              fullWidth
              size="lg"
              loading={loading}
              onPress={step === 'request' ? handleRequestCode : handleResetPassword}
              className="mt-6"
            />
            <Button
              title={step === 'request' ? t('auth.backToSignIn') : t('auth.useDifferentEmail')}
              variant="ghost"
              fullWidth
              size="md"
              onPress={handleBack}
              className="mt-2"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
};
