import React from 'react';
import { Text, TextProps } from 'react-native';

type Variant = 'h1' | 'h2' | 'h3' | 'h4' | 'body' | 'bodyLg' | 'caption' | 'label';
type Color = 'primary' | 'secondary' | 'muted' | 'accent' | 'success' | 'danger' | 'warning';

interface TypographyProps extends TextProps {
  variant?: Variant;
  color?: Color;
  children: React.ReactNode;
  className?: string;
}

const variantClasses: Record<Variant, string> = {
  h1: 'text-3xl font-bold tracking-tight',
  h2: 'text-2xl font-bold tracking-tight',
  h3: 'text-xl font-semibold',
  h4: 'text-base font-semibold',
  bodyLg: 'text-base',
  body: 'text-sm',
  caption: 'text-xs',
  label: 'text-xs font-medium uppercase tracking-wider',
};

const colorClasses: Record<Color, string> = {
  primary: 'text-zinc-900 dark:text-zinc-50',
  secondary: 'text-zinc-500 dark:text-zinc-400',
  muted: 'text-zinc-500 dark:text-zinc-400',
  accent: 'text-primary-500 dark:text-primary-400',
  success: 'text-green-600 dark:text-green-400',
  danger: 'text-red-500 dark:text-red-400',
  warning: 'text-amber-500 dark:text-amber-400',
};

export const Typography = ({
  variant = 'body',
  color = 'primary',
  children,
  className = '',
  ...props
}: TypographyProps) => (
  <Text className={`${variantClasses[variant]} ${colorClasses[color]} ${className}`} {...props}>
    {children}
  </Text>
);
