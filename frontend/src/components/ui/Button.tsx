import React from 'react';

type ButtonVariant = 'primary' | 'lavender' | 'outline' | 'danger' | 'ghost';
type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
}

const variantStyles: Record<ButtonVariant, string> = {
  primary:
    'bg-brand text-white hover:bg-brand-hover active:bg-brand-active border border-transparent',
  lavender:
    'bg-lavender text-brand hover:bg-lavender-hover border border-transparent',
  outline:
    'bg-white text-brand border border-border hover:border-border-strong hover:bg-surface-subtle',
  danger:
    'bg-white text-danger-text border border-danger-bg hover:bg-danger-bg',
  ghost:
    'bg-transparent text-ink-secondary hover:bg-lavender-muted hover:text-ink border border-transparent',
};

const sizeStyles: Record<ButtonSize, string> = {
  sm: 'h-9 px-3.5 text-xs font-semibold rounded-[10px] gap-1.5',
  md: 'h-11 px-4 text-sm font-semibold rounded-[12px] gap-2',
  lg: 'h-12 px-5 text-sm font-semibold rounded-[12px] gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  fullWidth = false,
  className = '',
  type = 'button',
  ...props
}: ButtonProps) {
  return (
    <button
      type={type}
      className={`inline-flex items-center justify-center transition-colors disabled:opacity-50 disabled:pointer-events-none ${variantStyles[variant]} ${sizeStyles[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...props}
    />
  );
}
