import { useRef, useState, type DragEvent } from 'react';
import { Upload, AlertCircle, FileUp } from 'lucide-react';
import { formatBytes } from '@/lib/format';
import { useI18n } from '@/i18n/I18nContext';

interface UploadZoneProps {
  accept: string;
  onFileSelect: (file: File) => void;
  title?: string;
  subtitle?: string;
  formatsLabel?: string;
  maxSizeBytes?: number;
  error?: string | null;
  disabled?: boolean;
  compact?: boolean;
}

export function UploadZone({
  accept,
  onFileSelect,
  title,
  subtitle,
  formatsLabel,
  maxSizeBytes,
  error,
  disabled = false,
  compact = false,
}: UploadZoneProps) {
  const { t } = useI18n();
  const inputRef = useRef<HTMLInputElement>(null);
  const [dragging, setDragging] = useState(false);
  const effectiveTitle = title ?? t.workspace.dropTitle;
  const effectiveSubtitle = subtitle ?? t.workspace.dropSubtitle;

  const handleDragOver = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    if (!disabled) setDragging(true);
  };

  const handleDragLeave = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
  };

  const handleDrop = (e: DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setDragging(false);
    if (disabled) return;
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelect(file);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) onFileSelect(file);
    // Reset input so selecting the same file again still triggers onChange
    e.target.value = '';
  };

  return (
    <div className="space-y-3">
      <div
        role="button"
        tabIndex={disabled ? -1 : 0}
        aria-label={title}
        onClick={() => !disabled && inputRef.current?.click()}
        onKeyDown={(e) => {
          if (!disabled && (e.key === 'Enter' || e.key === ' ')) {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        className={`group relative overflow-hidden rounded-2xl border border-dashed transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF]/60 ${
          compact ? 'px-6 py-10' : 'px-6 py-16 sm:py-20'
        } ${
          dragging
            ? 'border-[var(--void-accent)] bg-[var(--void-accent-soft)] shadow-[0_0_0_4px_rgba(37,99,235,0.12)]'
            : 'border-[var(--void-border-strong)] bg-[var(--void-surface)] hover:border-[var(--void-accent)]/60 hover:bg-[var(--void-surface-muted)]'
        } ${disabled ? 'opacity-50 pointer-events-none' : 'cursor-pointer'}`}
      >
        <input
          ref={inputRef}
          type="file"
          accept={accept}
          onChange={handleChange}
          className="hidden"
          disabled={disabled}
        />

        {/* Ambient radial light on drag */}
        <div
          aria-hidden="true"
          className={`pointer-events-none absolute inset-0 transition-opacity duration-300 ${
            dragging ? 'opacity-100' : 'opacity-0 group-hover:opacity-60'
          }`}
          style={{
            background:
              'radial-gradient(420px circle at 50% 45%, rgba(76, 141, 255, 0.08), transparent 70%)',
          }}
        />

        <div className="relative flex flex-col items-center text-center">
          <div
            className={`flex h-14 w-14 items-center justify-center rounded-2xl border transition-all duration-200 ${
              dragging
                ? 'border-[var(--void-accent)]/60 bg-[var(--void-accent-soft)] text-[var(--void-accent)] -translate-y-1'
                : 'border-[var(--void-border)] bg-[var(--void-surface-muted)] text-[var(--void-fg-secondary)] group-hover:border-[var(--void-border-strong)] group-hover:text-[var(--void-fg)]'
            }`}
          >
            {dragging ? (
              <FileUp className="h-6 w-6" strokeWidth={1.6} />
            ) : (
              <Upload className="h-6 w-6" strokeWidth={1.6} />
            )}
          </div>

          <h3 className="mt-5 font-[var(--font-display)] text-lg font-medium tracking-[-0.01em] text-[var(--void-fg)]">
            {dragging ? t.workspace.dropRelease : effectiveTitle}
          </h3>
          <p className="mt-1.5 text-sm text-[var(--void-fg-secondary)]">{effectiveSubtitle}</p>

          <div className="mt-5">
            <span className="inline-flex h-8 items-center justify-center rounded-lg border border-[var(--void-border)] bg-[var(--void-surface-muted)] px-3 text-xs font-medium text-[var(--void-fg)] transition-colors group-hover:border-[var(--void-border-strong)]">
              {t.workspace.selectFile}
            </span>
          </div>

          {(formatsLabel || maxSizeBytes) && (
            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 text-xs text-[var(--void-fg-muted)]">
              {formatsLabel && <span>{formatsLabel}</span>}
              {maxSizeBytes && (
                <span>
                  {t.workspace.localLimit}: {formatBytes(maxSizeBytes, 0)}
                </span>
              )}
              <span>{t.workspace.processedLocally}</span>
            </div>
          )}
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-[#451E24] bg-[#170F12] px-4 py-3 text-sm text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}
    </div>
  );
}
