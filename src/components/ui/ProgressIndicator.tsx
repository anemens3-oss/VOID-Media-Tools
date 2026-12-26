import { X } from 'lucide-react';
import { Button } from './Button';

interface ProgressIndicatorProps {
  progress: number; // 0 to 100
  stage: string;
  detail?: string;
  fileName?: string;
  onCancel?: () => void;
  indeterminate?: boolean;
}

export function ProgressIndicator({
  progress,
  stage,
  detail,
  fileName,
  onCancel,
  indeterminate = false,
}: ProgressIndicatorProps) {
  const clamped = Math.max(0, Math.min(100, Math.round(progress)));

  return (
    <div
      role="status"
      aria-live="polite"
      className="rounded-2xl border border-[#252B34] bg-[#101216] p-5 sm:p-6"
    >
      <div className="flex items-start justify-between gap-4">
        <div className="min-w-0">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-2 w-2 rounded-full bg-[#4C8DFF] shadow-[0_0_10px_#4C8DFF]" />
            <p className="text-sm font-medium text-[#F4F6F8]">{stage}</p>
          </div>
          {fileName && (
            <p className="mt-1 truncate font-[var(--font-mono)] text-xs text-[#626B78]">
              {fileName}
            </p>
          )}
          {detail && <p className="mt-1 text-xs text-[#969DA8]">{detail}</p>}
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {!indeterminate && (
            <span className="font-[var(--font-mono)] text-sm font-medium tabular-nums text-[#F4F6F8]">
              {clamped}%
            </span>
          )}
          {onCancel && (
            <Button variant="ghost" size="sm" onClick={onCancel} iconLeft={<X className="h-3.5 w-3.5" />}>
              Cancel
            </Button>
          )}
        </div>
      </div>

      <div className="relative mt-4 h-1.5 w-full overflow-hidden rounded-full bg-[#1C212A]">
        {indeterminate ? (
          <div className="h-full w-1/3 rounded-full bg-gradient-to-r from-transparent via-[#4C8DFF] to-transparent animate-void-shimmer" />
        ) : (
          <div
            className="relative h-full rounded-full bg-[#4C8DFF] transition-all duration-200 ease-out"
            style={{ width: `${clamped}%` }}
          >
            <div className="absolute inset-0 bg-gradient-to-r from-transparent via-white/25 to-transparent animate-void-shimmer" />
          </div>
        )}
      </div>
    </div>
  );
}
