import React, { useState } from 'react';
import { View, Text, Alert } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Screen } from '@components/Screen';
import { Input } from '@components/Input';
import { Button } from '@components/Button';
import { AuthGate } from '@components/AuthGate/AuthGate';
import { useAuthStore } from '@features/auth/store/useAuthStore';
import { formatInitials } from '@utils/formatters';
import { isValidName, isValidEmail } from '@utils/validators';
import { RootStackNavigationProp } from '@navigation/types';

export const EditProfileScreen = () => {
  const navigation = useNavigation<RootStackNavigationProp>();
  const isAuthenticated = useAuthStore(state => state.isAuthenticated);
  const user = useAuthStore(state => state.user);
  const updateProfile = useAuthStore(state => state.updateProfile);
  const [name, setName] = useState(user?.name ?? '');
  const [email, setEmail] = useState(user?.email ?? '');
  const [errors, setErrors] = useState<{ name?: string; email?: string }>({});
  const [saving, setSaving] = useState(false);

  const handleSave = async () => {
    const next: typeof errors = {};
    if (!isValidName(name)) next.name = 'Name must be at least 2 characters';
    if (!isValidEmail(email)) next.email = 'Enter a valid email';
    setErrors(next);
    if (Object.keys(next).length > 0) return;

    setSaving(true);
    try {
      await updateProfile({ name });
      Alert.alert('Saved', 'Your profile has been updated.');
      navigation.goBack();
    } catch (error) {
      Alert.alert('Could not save', String(error ?? 'Something went wrong. Please try again.'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <AuthGate
      isAuthenticated={isAuthenticated}
      onSignInPress={() => navigation.navigate('Auth', { screen: 'Login' })}
      title="Sign in to edit your profile"
      subtitle="Update your name, email, and photo after signing in."
    >
    <Screen keyboardAvoiding scrollable className="bg-surface-subtle">
      <View className="items-center py-8">
        <View className="w-20 h-20 rounded-full bg-primary-500 items-center justify-center mb-2">
          <Text className="text-white text-2xl font-bold">{formatInitials(name || 'U')}</Text>
        </View>
      </View>

      <View className="px-5 gap-4">
        <Input
          label="Full Name"
          value={name}
          onChangeText={setName}
          error={errors.name}
          autoComplete="name"
        />
        <Input
          label="Email"
          value={email}
          onChangeText={setEmail}
          error={errors.email}
          hint="Email is used to sign in and cannot be changed here."
          editable={false}
          keyboardType="email-address"
          autoComplete="email"
        />
        <Button
          title="Save Changes"
          fullWidth
          size="lg"
          loading={saving}
          onPress={handleSave}
          className="mt-2"
        />
      </View>
    </Screen>
    </AuthGate>
  );
};
