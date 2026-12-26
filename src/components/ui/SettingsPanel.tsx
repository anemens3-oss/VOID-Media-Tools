import { useState, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

export function SettingsPanel({
  title = 'Output settings',
  subtitle,
  children,
  footer,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  return (
    <div className="rounded-xl border border-[#222730] bg-[#0F1115] overflow-hidden">
      <div className="border-b border-[#1A1E26] px-4 py-3">
        <h3 className="text-[13px] font-medium text-[#F2F4F7]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-[#5F6775]">{subtitle}</p>}
      </div>
      <div className="space-y-4 p-4">{children}</div>
      {footer && (
        <div className="border-t border-[#1A1E26] bg-[#0C0E12] px-4 py-3.5">
          {footer}
        </div>
      )}
    </div>
  );
}

export function SettingRow({
  label,
  valueLabel,
  hint,
  children,
}: {
  label: string;
  valueLabel?: string;
  hint?: string;
  children: ReactNode;
}) {
  return (
    <div className="space-y-1.5">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-[#C8D0DB]">{label}</label>
        {valueLabel && (
          <span className="font-[var(--font-mono)] text-[11px] text-[#4C8DFF]">{valueLabel}</span>
        )}
      </div>
      {children}
      {hint && <p className="text-[11px] leading-relaxed text-[#5F6775]">{hint}</p>}
    </div>
  );
}

export function AdvancedSection({
  title = 'Advanced settings',
  defaultOpen = false,
  children,
}: {
  title?: string;
  defaultOpen?: boolean;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className="border-t border-[#1C212A] pt-3">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="flex w-full items-center justify-between py-1 text-xs font-medium text-[#9098A6] hover:text-[#F2F4F7] transition-colors cursor-pointer"
      >
        <span>{title}</span>
        <ChevronDown
          className={`h-3.5 w-3.5 transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>
      {open && <div className="mt-3 space-y-4">{children}</div>}
    </div>
  );
}

export function FormatSelector<T extends string>({
  options,
  value,
  onChange,
  disabledValues = [],
}: {
  options: Array<{ value: T; label: string; note?: string }>;
  value: T;
  onChange: (value: T) => void;
  disabledValues?: T[];
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
      {options.map((opt) => {
        const active = value === opt.value;
        const disabled = disabledValues.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={`flex flex-col items-center justify-center rounded-lg border px-2.5 py-2 text-center transition-colors duration-120 cursor-pointer disabled:opacity-35 disabled:pointer-events-none ${
              active
                ? 'border-[#4C8DFF] bg-[#4C8DFF]/10 text-[#F2F4F7]'
                : 'border-[#222730] bg-[#14171D] text-[#9098A6] hover:border-[#323946] hover:text-[#F2F4F7]'
            }`}
          >
            <span className="font-[var(--font-mono)] text-xs font-medium uppercase">
              {opt.label}
            </span>
            {opt.note && (
              <span className="mt-0.5 text-[10px] text-[#5F6775]">{opt.note}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
