import React from 'react';

interface CardProps extends React.HTMLAttributes<HTMLElement> {
  as?: 'div' | 'section' | 'article';
  padding?: 'none' | 'sm' | 'md' | 'lg';
  elevated?: boolean;
}

const PADDING_MAP = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function Card({
  as: Component = 'section',
  padding = 'md',
  elevated = false,
  className = '',
  children,
  ...rest
}: CardProps) {
  return (
    <Component
      className={`min-w-0 rounded-[24px] border border-[#E1E7DF] bg-white ${
        elevated ? 'shadow-[0_8px_24px_rgba(22,38,31,0.06)]' : 'shadow-xs'
      } ${PADDING_MAP[padding]} ${className}`}
      {...rest}
    >
      {children}
    </Component>
  );
}
