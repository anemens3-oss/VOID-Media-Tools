import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'accent';
  size?: 'sm' | 'md' | 'lg';
  loading?: boolean;
  iconLeft?: ReactNode;
  iconRight?: ReactNode;
}

const VARIANT_CLASSES: Record<NonNullable<ButtonProps['variant']>, string> = {
  primary:
    'bg-[#F4F6F8] text-[#08090B] hover:bg-white active:scale-[0.985] shadow-[0_1px_0_rgba(255,255,255,0.4)_inset,0_6px_20px_-6px_rgba(76,141,255,0.22)]',
  accent:
    'bg-[#4C8DFF] text-white hover:bg-[#6BA2FF] active:scale-[0.985] shadow-[0_6px_22px_-6px_rgba(76,141,255,0.5)]',
  secondary:
    'bg-[#151920] text-[#F4F6F8] border border-[#252B34] hover:border-[#343D4B] hover:bg-[#1A1F28] active:scale-[0.985]',
  ghost:
    'bg-transparent text-[#969DA8] hover:text-[#F4F6F8] hover:bg-[#151920]/80 active:scale-[0.985]',
  danger:
    'bg-[#1F1215] text-[#F87171] border border-[#451E24] hover:bg-[#2A1519] hover:border-[#6B2B33] active:scale-[0.985]',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-10 px-4 text-sm rounded-xl gap-2',
  lg: 'h-11 px-5 text-sm rounded-xl gap-2',
};

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      loading = false,
      disabled,
      iconLeft,
      iconRight,
      className = '',
      children,
      type = 'button',
      ...props
    },
    ref,
  ) => {
    const isDisabled = disabled || loading;
    return (
      <button
        ref={ref}
        type={type}
        disabled={isDisabled}
        className={`inline-flex items-center justify-center font-medium transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#08090B] disabled:opacity-45 disabled:pointer-events-none cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : iconLeft}
        {children}
        {!loading && iconRight}
      </button>
    );
  },
);

Button.displayName = 'Button';
