import type { ReactNode } from 'react';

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
    <div className="rounded-2xl border border-[#252B34] bg-[#101216] overflow-hidden">
      <div className="border-b border-[#1D222B] px-5 py-4">
        <h3 className="text-sm font-medium text-[#F4F6F8]">{title}</h3>
        {subtitle && <p className="mt-0.5 text-xs text-[#626B78]">{subtitle}</p>}
      </div>
      <div className="space-y-5 p-5">{children}</div>
      {footer && (
        <div className="border-t border-[#1D222B] bg-[#0D1014] px-5 py-4">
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
    <div className="space-y-2">
      <div className="flex items-center justify-between gap-2">
        <label className="text-xs font-medium text-[#C8D0DB]">{label}</label>
        {valueLabel && (
          <span className="font-[var(--font-mono)] text-xs text-[#4C8DFF]">{valueLabel}</span>
        )}
      </div>
      {children}
      {hint && <p className="text-[11px] leading-relaxed text-[#626B78]">{hint}</p>}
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
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
      {options.map((opt) => {
        const active = value === opt.value;
        const disabled = disabledValues.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            disabled={disabled}
            onClick={() => onChange(opt.value)}
            className={`flex flex-col items-center justify-center rounded-xl border px-3 py-2.5 text-center transition-all duration-150 cursor-pointer disabled:opacity-35 disabled:pointer-events-none ${
              active
                ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8] shadow-[0_0_0_1px_rgba(76,141,255,0.2)]'
                : 'border-[#252B34] bg-[#151920] text-[#969DA8] hover:border-[#343D4B] hover:text-[#F4F6F8]'
            }`}
          >
            <span className="font-[var(--font-mono)] text-xs font-medium uppercase">
              {opt.label}
            </span>
            {opt.note && (
              <span className="mt-0.5 text-[10px] text-[#626B78]">{opt.note}</span>
            )}
          </button>
        );
      })}
    </div>
  );
}
