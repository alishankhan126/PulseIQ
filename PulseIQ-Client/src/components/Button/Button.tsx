import React from 'react';
import { Text, ActivityIndicator, PressableProps, View } from 'react-native';
import { PressableScale } from '@components/PressableScale';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';
type Size = 'sm' | 'md' | 'lg';

interface ButtonProps extends PressableProps {
  title: string;
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  fullWidth?: boolean;
  leftIcon?: React.ReactNode;
  rightIcon?: React.ReactNode;
}

const containerClasses: Record<Variant, string> = {
  primary: 'bg-primary-500 active:bg-primary-600',
  secondary: 'bg-zinc-100 dark:bg-zinc-800 active:bg-zinc-200 dark:active:bg-zinc-700',
  ghost: 'bg-transparent',
  danger: 'bg-danger-500 active:bg-red-600',
};

const textClasses: Record<Variant, string> = {
  primary: 'text-white',
  secondary: 'text-zinc-800 dark:text-zinc-100',
  ghost: 'text-primary-500 dark:text-primary-400',
  danger: 'text-white',
};

const sizeClasses: Record<Size, string> = {
  sm: 'h-9 px-4 rounded-xl',
  md: 'h-12 px-5 rounded-2xl',
  lg: 'h-14 px-6 rounded-2xl',
};

const textSizeClasses: Record<Size, string> = {
  sm: 'text-sm',
  md: 'text-sm',
  lg: 'text-base',
};

export const Button = ({
  title,
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  leftIcon,
  rightIcon,
  disabled,
  ...props
}: ButtonProps) => {
  const isDisabled = disabled || loading;

  return (
    <PressableScale
      className={`
        ${containerClasses[variant]}
        ${sizeClasses[size]}
        ${fullWidth ? 'w-full' : ''}
        flex-row items-center justify-center gap-2
        ${isDisabled ? 'opacity-50' : ''}
      `}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityState={{ disabled: isDisabled }}
      {...props}>
      {loading ? (
        <ActivityIndicator size="small" color={variant === 'secondary' ? '#3F3F46' : '#fff'} />
      ) : (
        <>
          {leftIcon && <View>{leftIcon}</View>}
          <Text className={`font-semibold ${textClasses[variant]} ${textSizeClasses[size]}`}>
            {title}
          </Text>
          {rightIcon && <View>{rightIcon}</View>}
        </>
      )}
    </PressableScale>
  );
};
