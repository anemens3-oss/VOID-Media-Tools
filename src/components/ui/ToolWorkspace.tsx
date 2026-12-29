import { Link } from 'react-router-dom';
import { ChevronRight, ShieldCheck, AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { CATEGORY_META, type ToolCategory } from '@/data/tools';
import { useI18n } from '@/i18n/I18nContext';
import { YandexAdBlock } from '@/components/ads/YandexAdBlock';
import { YANDEX_ADS_TOOL_BLOCK_ID } from '@/config/ads';

interface ToolWorkspaceProps {
  category: ToolCategory;
  title: string;
  description: string;
  badge?: string;
  privacyNote?: string;
  error?: string | null;
  embedded?: boolean;
  children: ReactNode;
}

export function ToolWorkspace({
  category,
  title,
  description,
  badge = 'Local browser processing',
  privacyNote,
  error,
  embedded = false,
  children,
}: ToolWorkspaceProps) {
  const { t } = useI18n();
  const catMeta = CATEGORY_META[category];
  const catLabel =
    category === 'video'
      ? t.nav.video
      : category === 'audio'
        ? t.nav.audio
        : t.nav.images;
  const effectivePrivacy = privacyNote ?? t.workspace.privacyNote;

  return (
    <div className="mx-auto w-full max-w-[1120px] px-4 sm:px-6 pt-7 pb-20 sm:pt-10 sm:pb-24">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[var(--void-fg-muted)]">
        <Link to="/" className="hover:text-[var(--void-fg)] transition-colors">
          {t.workspace.tools}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <Link to={catMeta.route} className="hover:text-[var(--void-fg)] transition-colors">
          {catLabel}
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-[var(--void-fg-secondary)]">{title}</span>
      </nav>

      <header className="mt-4 flex flex-col gap-3 border-b border-[var(--void-border)] pb-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          {embedded ? (
            <h2 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-[var(--void-fg)]">
              {title}
            </h2>
          ) : (
            <h1 className="text-2xl sm:text-[28px] font-semibold tracking-[-0.025em] text-[var(--void-fg)]">
              {title}
            </h1>
          )}
          <p className="mt-1 text-sm text-[var(--void-fg-secondary)]">{description}</p>
        </div>

        <div className="flex items-center gap-3 text-xs text-[var(--void-fg-muted)] shrink-0">
          <span className="rounded-md border border-[var(--void-border)] bg-[var(--void-surface-muted)] px-2 py-0.5 font-[var(--font-mono)] text-[10.5px] text-[var(--void-fg-secondary)]">
            {badge}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--void-accent)]" strokeWidth={1.7} />
            {effectivePrivacy}
          </span>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="mt-5 flex items-start gap-2.5 rounded-lg border border-[#3E1D22] bg-[#180E10] px-3.5 py-2.5 text-[13px] text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      <div className="mt-6 space-y-5">{children}</div>

      <YandexAdBlock blockId={YANDEX_ADS_TOOL_BLOCK_ID} minHeight={96} className="mt-10" />
    </div>
  );
}
