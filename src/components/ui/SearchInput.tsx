import { forwardRef, type InputHTMLAttributes } from 'react';
import { Search, X } from 'lucide-react';

interface SearchInputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'onChange'> {
  value: string;
  onChange: (value: string) => void;
  shortcutHint?: string;
}

export const SearchInput = forwardRef<HTMLInputElement, SearchInputProps>(
  ({ value, onChange, placeholder = 'What would you like to do?', shortcutHint, className = '', ...props }, ref) => {
    return (
      <div className={`relative flex items-center ${className}`}>
        <Search className="pointer-events-none absolute left-4 h-4 w-4 text-[#626B78]" strokeWidth={1.75} />
        <input
          ref={ref}
          type="text"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-12 w-full rounded-2xl border border-[#252B34] bg-[#101216] pl-11 pr-11 sm:pr-14 text-[13px] text-[#F4F6F8] placeholder-[#626B78] transition-all duration-150 focus:border-[#4C8DFF]/70 focus:bg-[#13171D] focus:outline-none focus:ring-4 focus:ring-[#4C8DFF]/10"
          {...props}
        />
        <div className="absolute right-3 flex items-center gap-1.5">
          {value ? (
            <button
              type="button"
              onClick={() => onChange('')}
              aria-label="Clear search"
              className="flex h-7 w-7 items-center justify-center rounded-lg text-[#969DA8] hover:bg-[#1A1F28] hover:text-[#F4F6F8] transition-colors cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : (
            shortcutHint && (
              <kbd className="hidden sm:inline-flex items-center rounded-md border border-[#252B34] bg-[#151920] px-2 py-0.5 font-[var(--font-mono)] text-[10px] text-[#626B78]">
                {shortcutHint}
              </kbd>
            )
          )}
        </div>
      </div>
    );
  },
);

SearchInput.displayName = 'SearchInput';
