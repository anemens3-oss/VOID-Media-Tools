import { forwardRef, type ButtonHTMLAttributes } from 'react';

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  label: string;
  size?: 'sm' | 'md' | 'lg';
  variant?: 'default' | 'ghost' | 'danger';
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ label, size = 'md', variant = 'default', className = '', type = 'button', children, ...props }, ref) => {
    const sizes = {
      sm: 'h-8 w-8 rounded-lg',
      md: 'h-9 w-9 rounded-xl',
      lg: 'h-10 w-10 rounded-xl',
    };
    const variants = {
      default: 'bg-[#151920] border border-[#252B34] text-[#C8D0DB] hover:border-[#343D4B] hover:text-[#F4F6F8] hover:bg-[#1A1F28]',
      ghost: 'bg-transparent text-[#969DA8] hover:text-[#F4F6F8] hover:bg-[#151920]',
      danger: 'bg-[#151920] border border-[#252B34] text-[#969DA8] hover:text-[#F87171] hover:border-[#451E24] hover:bg-[#1F1215]',
    };
    return (
      <button
        ref={ref}
        type={type}
        aria-label={label}
        title={label}
        className={`inline-flex items-center justify-center transition-all duration-150 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF]/60 disabled:opacity-40 cursor-pointer ${sizes[size]} ${variants[variant]} ${className}`}
        {...props}
      >
        {children}
      </button>
    );
  },
);

IconButton.displayName = 'IconButton';
