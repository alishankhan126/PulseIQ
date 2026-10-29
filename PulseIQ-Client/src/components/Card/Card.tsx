import React from 'react';
import { View, ViewProps } from 'react-native';

interface CardProps extends ViewProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'outlined' | 'ghost';
}

export const Card = ({ children, className = '', variant = 'default', ...props }: CardProps) => {
  const base = {
    default: 'bg-white dark:bg-zinc-900 border border-zinc-100 dark:border-zinc-800 rounded-2xl',
    outlined: 'bg-transparent border border-zinc-200 dark:border-zinc-700 rounded-2xl',
    ghost: 'bg-zinc-50 dark:bg-zinc-900 rounded-2xl',
  }[variant];

  return (
    <View className={`${base} p-4 ${className}`} {...props}>
      {children}
    </View>
  );
};
