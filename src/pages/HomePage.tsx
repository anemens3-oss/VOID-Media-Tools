import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Download, HardDrive, Lock, UserX } from 'lucide-react';
import { TOOLS, type ToolCategory } from '@/data/tools';
import { PLATFORMS } from '@/data/platforms';
import { useI18n } from '@/i18n/I18nContext';
import { PLATFORM_TRANSLATIONS, TOOL_TRANSLATIONS } from '@/i18n/translations';
import { ToolCard } from '@/components/ui/ToolCard';
import { SearchInput } from '@/components/ui/SearchInput';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { useSeo } from '@/lib/seo';

type FilterValue = 'all' | ToolCategory;

export function HomePage() {
  const { lang, t } = useI18n();

  useSeo({
    title: 'VOID Media Tools — Fast, Local Media Toolkit',
    description:
      'Convert, compress, trim, resize, and inspect video, audio, and image files directly in your browser. Free and private.',
    canonicalPath: '/',
  });

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterValue>('all');

  const filters: Array<{ value: FilterValue; label: string }> = [
    { value: 'all', label: t.home.filterAll },
    { value: 'video', label: t.home.filterVideo },
    { value: 'audio', label: t.home.filterAudio },
    { value: 'images', label: t.home.filterImages },
  ];

  const popularTools = useMemo(() => TOOLS.filter((tool) => tool.popular), []);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCat = filter === 'all' || tool.category === filter;
      if (!matchesCat) return false;
      if (!q) return true;
      const ru = TOOL_TRANSLATIONS[tool.id];
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.flowLabel.toLowerCase().includes(q) ||
        (ru?.name.toLowerCase().includes(q) ?? false) ||
        (ru?.description.toLowerCase().includes(q) ?? false) ||
        tool.formats.some((f) => f.toLowerCase().includes(q)) ||
        tool.keywords.some((k) => k.includes(q))
      );
    });
  }, [query, filter]);

  const showPopular = filter === 'all' && !query.trim();

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-10 sm:py-14 space-y-12">
      <section className="space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h1 className="text-[30px] sm:text-[38px] font-semibold leading-[1.1] tracking-[-0.03em] text-[#F2F4F7]">
              {t.home.title}
            </h1>
            <p className="mt-2 text-sm sm:text-[15px] text-[#9098A6]">
              {t.home.subtitle}
            </p>
          </div>

          <Link
            to="/import"
            className="inline-flex h-10 items-center justify-center gap-2 self-start lg:self-auto rounded-lg border border-[#262C36] bg-[#14171D] px-4 text-[13px] font-medium text-[#F2F4F7] transition-colors hover:border-[#3A4352] hover:bg-[#191D25] shrink-0"
          >
            <Download className="h-4 w-4 text-[#4C8DFF]" />
            {t.home.importBtn}
          </Link>
        </div>

        <div className="max-w-2xl">
          <SearchInput
            value={query}
            onChange={setQuery}
            placeholder={t.home.searchPlaceholder}
            shortcutHint="⌘K"
          />
        </div>

        <div className="flex items-center justify-between gap-4 border-b border-[#1D2129]">
          <div className="flex items-center gap-5 overflow-x-auto" role="tablist" aria-label="Filter tools by category">
            {filters.map((f) => {
              const active = filter === f.value;
              return (
                <button
                  key={f.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(f.value)}
                  className={`relative pb-3 text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'text-[#F2F4F7]' : 'text-[#9098A6] hover:text-[#F2F4F7]'
                  }`}
                >
                  {f.label}
                  {active && (
                    <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#4C8DFF]" />
                  )}
                </button>
              );
            })}
          </div>
          <span className="pb-3 font-[var(--font-mono)] text-[11px] text-[#5F6775] shrink-0">
            {filteredTools.length} {filteredTools.length === 1 ? t.home.toolSingular : t.home.toolPlural}
          </span>
        </div>
      </section>

      {showPopular && (
        <section className="space-y-3.5">
          <h2 className="text-xs font-medium uppercase tracking-[0.1em] text-[#5F6775]">
            {t.home.popular}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {popularTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        </section>
      )}

      <section className="space-y-3.5">
        <div className="flex items-center justify-between">
          <h2 className="text-xs font-medium uppercase tracking-[0.1em] text-[#5F6775]">
            {showPopular
              ? t.home.allTools
              : query.trim()
                ? `${t.home.resultsFor} “${query.trim()}”`
                : `${filters.find((f) => f.value === filter)?.label}`}
          </h2>
          {(query || filter !== 'all') && (
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="text-xs text-[#9098A6] hover:text-[#F2F4F7] cursor-pointer"
            >
              {t.home.reset}
            </button>
          )}
        </div>

        {filteredTools.length === 0 ? (
          <div className="rounded-xl border border-[#222730] bg-[#0F1115] py-14 text-center px-4">
            <p className="text-sm font-medium text-[#F2F4F7]">
              {t.home.noResults} “{query}”.
            </p>
            <p className="mt-1.5 text-xs text-[#9098A6]">{t.home.noResultsHint}</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}
      </section>

      <section className="border-t border-[#1D2129] pt-10">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="text-base font-semibold tracking-[-0.015em] text-[#F2F4F7]">
              {t.home.platformsTitle}
            </h2>
            <p className="mt-1 text-xs sm:text-[13px] text-[#9098A6]">
              {t.home.platformsSubtitle}
            </p>
          </div>
          <Link
            to="/import"
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4C8DFF] hover:text-[#6BA2FF]"
          >
            {t.home.analyzeUrl}
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="mt-5 overflow-hidden rounded-xl border border-[#222730] bg-[#0F1115] divide-y divide-[#1A1E26]">
          {PLATFORMS.map((platform) => {
            const pLoc = lang === 'ru' ? PLATFORM_TRANSLATIONS[platform.id] : undefined;
            return (
              <Link
                key={platform.id}
                to={platform.route}
                className="group flex flex-col gap-2 px-4 py-3 sm:flex-row sm:items-center sm:justify-between transition-colors hover:bg-[#14171D]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <PlatformIcon id={platform.id} className="h-4 w-4 text-[#C8D0DB] shrink-0" />
                  <span className="text-[13px] font-medium text-[#F2F4F7] shrink-0">
                    {platform.name}
                  </span>
                  <span className="hidden md:inline truncate text-xs text-[#5F6775]">
                    {pLoc?.shortSummary ?? platform.shortSummary}
                  </span>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  <span className="font-[var(--font-mono)] text-[10.5px] text-[#9098A6]">
                    {pLoc?.statusLabel ?? platform.statusLabel}
                  </span>
                  <ArrowRight className="h-3.5 w-3.5 text-[#5F6775] group-hover:translate-x-0.5 group-hover:text-[#F2F4F7] transition-all" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 gap-6 border-t border-[#1D2129] pt-8 sm:grid-cols-3 text-xs">
        <div className="flex items-start gap-3">
          <UserX className="h-4 w-4 text-[#4C8DFF] shrink-0 mt-0.5" strokeWidth={1.7} />
          <div>
            <p className="font-medium text-[#F2F4F7]">{t.home.privacy1Title}</p>
            <p className="mt-0.5 text-[#9098A6]">{t.home.privacy1Desc}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <HardDrive className="h-4 w-4 text-[#4C8DFF] shrink-0 mt-0.5" strokeWidth={1.7} />
          <div>
            <p className="font-medium text-[#F2F4F7]">{t.home.privacy2Title}</p>
            <p className="mt-0.5 text-[#9098A6]">{t.home.privacy2Desc}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Lock className="h-4 w-4 text-[#4C8DFF] shrink-0 mt-0.5" strokeWidth={1.7} />
          <div>
            <p className="font-medium text-[#F2F4F7]">{t.home.privacy3Title}</p>
            <p className="mt-0.5 text-[#9098A6]">{t.home.privacy3Desc}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
