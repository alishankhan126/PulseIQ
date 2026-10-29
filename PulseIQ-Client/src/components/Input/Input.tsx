import React, { useState } from 'react';
import { PressableScale } from '@components/PressableScale';
import { View, TextInput, Text, TextInputProps } from 'react-native';
import Ionicons from 'react-native-vector-icons/Ionicons';

interface InputProps extends TextInputProps {
  label?: string;
  error?: string;
  hint?: string;
  leftIcon?: string;
}

export const Input = ({
  label,
  error,
  hint,
  leftIcon,
  secureTextEntry,
  ...props
}: InputProps) => {
  const [isSecure, setIsSecure] = useState(secureTextEntry ?? false);
  const hasPasswordToggle = secureTextEntry !== undefined;

  return (
    <View className="gap-1.5">
      {label && (
        <Text className="text-sm font-medium text-zinc-700 dark:text-zinc-300">{label}</Text>
      )}

      <View
        className={`
          flex-row items-center
          bg-zinc-50 dark:bg-zinc-900
          border rounded-xl px-3.5 h-12
          ${error ? 'border-red-400' : 'border-zinc-200 dark:border-zinc-700'}
        `}>
        {leftIcon && (
          <View className="mr-2">
            <Ionicons name={leftIcon} size={18} color="#A1A1AA" />
          </View>
        )}

        <TextInput
          className="flex-1 text-sm text-zinc-900 dark:text-zinc-50"
          placeholderTextColor="#A1A1AA"
          secureTextEntry={isSecure}
          accessibilityLabel={label ?? props.placeholder ?? 'Input'}
          {...props}
        />

        {hasPasswordToggle && (
          <PressableScale
            onPress={() => setIsSecure(prev => !prev)}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}>
            <Ionicons name={isSecure ? 'eye-outline' : 'eye-off-outline'} size={18} color="#A1A1AA" />
          </PressableScale>
        )}
      </View>

      {error && <Text className="text-xs text-red-500">{error}</Text>}
      {hint && !error && <Text className="text-xs text-zinc-500">{hint}</Text>}
    </View>
  );
};
