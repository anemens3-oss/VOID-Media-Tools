import { Link } from 'react-router-dom';
import { ChevronRight, ShieldCheck, AlertCircle } from 'lucide-react';
import type { ReactNode } from 'react';
import { CATEGORY_META, type ToolCategory } from '@/data/tools';

interface ToolWorkspaceProps {
  category: ToolCategory;
  title: string;
  description: string;
  badge?: string;
  privacyNote?: string;
  error?: string | null;
  children: ReactNode;
}

export function ToolWorkspace({
  category,
  title,
  description,
  badge = 'Browser-Local Processing',
  privacyNote = 'Files are processed directly on your device and never uploaded to external servers.',
  error,
  children,
}: ToolWorkspaceProps) {
  const catMeta = CATEGORY_META[category];

  return (
    <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 lg:px-8 pt-10 pb-20 sm:pt-14 sm:pb-28">
      {/* Breadcrumb */}
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#626B78]">
        <Link to="/" className="hover:text-[#C8D0DB] transition-colors">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to={catMeta.route} className="hover:text-[#C8D0DB] transition-colors">
          {catMeta.label}
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#C8D0DB]">{title}</span>
      </nav>

      {/* Tool Header */}
      <header className="mt-6 flex flex-col gap-4 border-b border-[#1E242E] pb-8 sm:flex-row sm:items-end sm:justify-between">
        <div className="max-w-2xl">
          <div className="inline-flex items-center gap-2 rounded-full border border-[#252B34] bg-[#101216] px-3 py-1 text-[11px] font-medium tracking-wide text-[#969DA8]">
            <span className="h-1.5 w-1.5 rounded-full bg-[#4C8DFF]" />
            {badge}
          </div>
          <h1 className="mt-4 font-[var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
            {title}
          </h1>
          <p className="mt-2.5 text-sm sm:text-base leading-relaxed text-[#969DA8]">
            {description}
          </p>
        </div>

        <div className="flex items-center gap-2 text-xs text-[#626B78] shrink-0">
          <ShieldCheck className="h-4 w-4 text-[#4C8DFF]" strokeWidth={1.6} />
          <span>{privacyNote}</span>
        </div>
      </header>

      {error && (
        <div
          role="alert"
          className="mt-6 flex items-start gap-3 rounded-xl border border-[#451E24] bg-[#170F12] px-4 py-3 text-sm text-[#FCA5A5]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
          <p className="leading-relaxed">{error}</p>
        </div>
      )}

      {/* Workspace Body */}
      <div className="mt-8 space-y-6">{children}</div>
    </div>
  );
}
