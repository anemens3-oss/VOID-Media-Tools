import { CheckCircle2, Download, RotateCcw } from 'lucide-react';
import { formatBytes, formatPercentDelta } from '@/lib/format';
import { Button } from './Button';

interface ResultPanelProps {
  title?: string;
  fileName: string;
  outputSize: number;
  originalSize?: number;
  mimeType?: string;
  extraMeta?: Array<{ label: string; value: string }>;
  onDownload: () => void;
  onReset: () => void;
  preview?: React.ReactNode;
  secondaryAction?: React.ReactNode;
}

export function ResultPanel({
  title = 'Ready to download',
  fileName,
  outputSize,
  originalSize,
  mimeType,
  extraMeta,
  onDownload,
  onReset,
  preview,
  secondaryAction,
}: ResultPanelProps) {
  const delta = originalSize ? formatPercentDelta(originalSize, outputSize) : null;

  return (
    <div className="animate-void-fade-up rounded-2xl border border-[#2A3443] bg-[#101216] overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1E242E] bg-[#13171D] px-5 py-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-[#253B5E] bg-[#132033] text-[#4C8DFF]">
            <CheckCircle2 className="h-[18px] w-[18px]" strokeWidth={1.75} />
          </div>
          <div className="min-w-0">
            <h3 className="text-sm font-medium text-[#F4F6F8]">{title}</h3>
            <p className="truncate font-[var(--font-mono)] text-xs text-[#969DA8]">{fileName}</p>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="rounded-lg border border-[#252B34] bg-[#151920] px-2.5 py-1 font-[var(--font-mono)] text-xs text-[#F4F6F8]">
            {formatBytes(outputSize)}
          </span>
          {delta && (
            <span
              className={`rounded-lg border px-2.5 py-1 font-[var(--font-mono)] text-xs ${
                delta.isSmaller
                  ? 'border-[#1E3B2B] bg-[#102018] text-[#6EE7B7]'
                  : 'border-[#3B301E] bg-[#201A10] text-[#FCD34D]'
              }`}
            >
              {delta.label}
            </span>
          )}
        </div>
      </div>

      {preview && (
        <div className="border-b border-[#1E242E] bg-[#0B0D10] p-5 flex items-center justify-center">
          {preview}
        </div>
      )}

      {(mimeType || (extraMeta && extraMeta.length > 0) || originalSize) && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-b border-[#1E242E] px-5 py-4">
          {originalSize !== undefined && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#626B78]">Original</p>
              <p className="mt-1 font-[var(--font-mono)] text-xs text-[#C8D0DB]">
                {formatBytes(originalSize)}
              </p>
            </div>
          )}
          <div>
            <p className="text-[11px] uppercase tracking-wider text-[#626B78]">Output</p>
            <p className="mt-1 font-[var(--font-mono)] text-xs text-[#F4F6F8]">
              {formatBytes(outputSize)}
            </p>
          </div>
          {mimeType && (
            <div>
              <p className="text-[11px] uppercase tracking-wider text-[#626B78]">MIME Type</p>
              <p className="mt-1 font-[var(--font-mono)] text-xs text-[#C8D0DB] truncate">
                {mimeType}
              </p>
            </div>
          )}
          {extraMeta?.map((item) => (
            <div key={item.label}>
              <p className="text-[11px] uppercase tracking-wider text-[#626B78]">{item.label}</p>
              <p className="mt-1 font-[var(--font-mono)] text-xs text-[#C8D0DB] truncate">
                {item.value}
              </p>
            </div>
          ))}
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-4">
        <div className="flex flex-wrap items-center gap-2.5">
          <Button
            variant="primary"
            size="md"
            onClick={onDownload}
            iconLeft={<Download className="h-4 w-4" />}
          >
            Download file
          </Button>
          {secondaryAction}
        </div>
        <Button
          variant="ghost"
          size="sm"
          onClick={onReset}
          iconLeft={<RotateCcw className="h-3.5 w-3.5" />}
        >
          Process another file
        </Button>
      </div>
    </div>
  );
}
