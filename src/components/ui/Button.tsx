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
    'bg-[#F2F4F7] text-[#090A0C] hover:bg-white active:bg-[#E2E6EC]',
  accent:
    'bg-[#4C8DFF] text-white hover:bg-[#5E98FF] active:bg-[#3B7CEB]',
  secondary:
    'bg-[#14171D] text-[#F2F4F7] border border-[#262C36] hover:border-[#3A4352] hover:bg-[#191D25]',
  ghost:
    'bg-transparent text-[#9098A6] hover:text-[#F2F4F7] hover:bg-[#14171D]',
  danger:
    'bg-[#1B1113] text-[#F87171] border border-[#3E1D22] hover:bg-[#241518]',
};

const SIZE_CLASSES: Record<NonNullable<ButtonProps['size']>, string> = {
  sm: 'h-8 px-3 text-xs rounded-lg gap-1.5',
  md: 'h-9 px-3.5 text-[13px] rounded-lg gap-2',
  lg: 'h-10 px-4 text-sm rounded-lg gap-2',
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
        className={`inline-flex items-center justify-center font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF]/60 focus-visible:ring-offset-2 focus-visible:ring-offset-[#090A0C] disabled:opacity-40 disabled:pointer-events-none cursor-pointer ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${className}`}
        {...props}
      >
        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : iconLeft}
        {children}
        {!loading && iconRight}
      </button>
    );
  },
);

Button.displayName = 'Button';
