import React from 'react';
import { Loader2 } from 'lucide-react';

export type ButtonVariant =
  | 'primary'
  | 'secondary'
  | 'accent'
  | 'outline'
  | 'heroLight'
  | 'bannerGold'
  | 'ghost'
  | 'danger'
  | 'orange';

export type ButtonSize = 'sm' | 'md' | 'lg';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  fullWidth?: boolean;
}

const LIGHT_SURFACE_FOCUS = 'focus-visible:ring-[#183B2B] focus-visible:ring-offset-[#FAF7F2]';
const DARK_SURFACE_FOCUS = 'focus-visible:ring-[#FAF7F2] focus-visible:ring-offset-[#16261F]';

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  primary: `bg-[#1F3A2E] text-[#F7F8FB] border border-transparent hover:bg-[#2D5241] hover:text-white active:bg-[#16261F] ${LIGHT_SURFACE_FOCUS}`,
  secondary: `bg-[#2D5241] text-[#F7F8FB] border border-transparent hover:bg-[#1F3A2E] hover:text-white active:bg-[#16261F] ${LIGHT_SURFACE_FOCUS}`,
  accent: `bg-[#C49A5A] text-[#16261F] font-bold border border-transparent hover:bg-[#B48847] hover:text-[#16261F] active:bg-[#9E753A] ${LIGHT_SURFACE_FOCUS}`,
  outline: `bg-white text-[#183B2B] border border-[#183B2B]/35 hover:bg-[#183B2B] hover:text-white hover:border-[#183B2B] active:bg-[#122C20] active:text-white ${LIGHT_SURFACE_FOCUS}`,
  heroLight: `bg-white text-[#183B2B] border border-white hover:bg-[#183B2B] hover:text-white hover:border-[#183B2B] active:bg-[#122C20] active:text-white ${DARK_SURFACE_FOCUS}`,
  bannerGold: `bg-[#FAF7F2] text-[#183B2B] border border-[#C49A5A] hover:bg-[#183B2B] hover:text-white hover:border-[#C49A5A] active:bg-[#122C20] active:text-white ${DARK_SURFACE_FOCUS}`,
  ghost: `bg-transparent text-[#16261F] border border-transparent hover:bg-[#E1E7DF]/70 hover:text-[#16261F] active:bg-[#DCE5D6] ${LIGHT_SURFACE_FOCUS}`,
  danger: `bg-[#FEF2F2] text-[#9F2D22] border border-[#F5C6C2] hover:bg-[#C03D31] hover:text-white hover:border-[#C03D31] active:bg-[#9F2D22] active:text-white focus-visible:ring-[#C03D31] focus-visible:ring-offset-white`,
  orange: `bg-[#B84D11] text-white border border-transparent hover:bg-[#9A3F0C] hover:text-white active:bg-[#7F3308] ${DARK_SURFACE_FOCUS}`,
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  sm: 'min-h-[36px] px-3.5 py-2 text-xs rounded-full gap-1.5',
  md: 'min-h-[42px] px-5 py-2.5 text-sm rounded-full gap-2',
  lg: 'min-h-[46px] px-6 py-3 text-base rounded-full gap-2',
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
      className={`inline-flex items-center justify-center font-semibold transition-all duration-200 cursor-pointer active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-55 disabled:active:scale-100 ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
      {...rest}
    >
      {loading && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
      {children}
    </button>
  );
}
