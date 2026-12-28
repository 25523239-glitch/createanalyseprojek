import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant = 'primary' | 'secondary' | 'accent' | 'outline' | 'ghost' | 'danger' | 'orange';
export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: 'bg-[#1F3A2E] text-[#F7F8FB] hover:bg-[#2D5241] border border-transparent',
  secondary: 'bg-[#2D5241] text-[#F7F8FB] hover:bg-[#1F3A2E] border border-transparent',
  accent: 'bg-[#C49A5A] text-[#16261F] font-bold hover:bg-[#B48847] border border-transparent',
  outline: 'bg-[#FAF7F2] text-[#16261F] border border-[#16261F]/30 hover:border-[#16261F] hover:bg-[#EAE0D3]/50',
  ghost: 'bg-transparent text-[#16261F] hover:bg-[#E1E7DF]/60 border border-transparent',
  danger: 'bg-[#FEF2F2] text-[#C03D31] border border-[#F5C6C2] hover:bg-[#FEE2E2]',
  orange: 'bg-[#DB6820] text-white hover:bg-[#B95214] border border-transparent',
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'px-3.5 py-2 text-xs rounded-full gap-1.5',
  md: 'px-5 py-2.5 text-sm rounded-full gap-2',
  lg: 'px-6 py-3 text-base rounded-full gap-2',
};

export function Button({
  variant = 'primary',
  size = 'md',
  loading = false,
  fullWidth = false,
  disabled,
  className = '',
  children,
  type = 'button',
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center font-semibold transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-55 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
