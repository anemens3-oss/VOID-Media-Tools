import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, HardDrive, Lock, UserX } from 'lucide-react';
import { TOOLS, type ToolCategory } from '@/data/tools';
import { PLATFORMS } from '@/data/platforms';
import { useI18n } from '@/i18n/I18nContext';
import { TOOL_TRANSLATIONS } from '@/i18n/translations';
import { ToolCard } from '@/components/ui/ToolCard';
import { SearchInput } from '@/components/ui/SearchInput';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { ImportMediaPage } from '@/pages/ImportMediaPage';
import { YandexAdBlock } from '@/components/ads/YandexAdBlock';
import { YANDEX_ADS_HOME_BLOCK_ID } from '@/config/ads';
import { useSeo, getCanonicalOrigin } from '@/lib/seo';

type FilterValue = 'all' | ToolCategory;

export function HomePage() {
  const { lang, t } = useI18n();

  const origin = getCanonicalOrigin();
  useSeo({
    title: 'VOID Media Tools — Скачивайте медиа без лишних действий',
    description:
      'Видео, музыка и изображения из YouTube, YouTube Music и Pinterest в доступном оригинальном качестве.',
    canonicalPath: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'VOID Media Tools',
      url: `${origin}/`,
      inLanguage: 'ru',
    },
  });

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterValue>('all');

  const filters: Array<{ value: FilterValue; label: string }> = [
    { value: 'all', label: t.home.filterAll },
    { value: 'video', label: t.home.filterVideo },
    { value: 'audio', label: t.home.filterAudio },
    { value: 'images', label: t.home.filterImages },
  ];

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

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-10 pb-16 sm:pt-14 sm:pb-20 space-y-16">
      {/* PRIMARY UNIFIED DOWNLOADER BLOCK */}
      <section className="mx-auto max-w-[760px] space-y-6">
        <ImportMediaPage
          embedded
          isMainHeading
          customTitle={
            lang === 'ru'
              ? 'Скачивайте медиа без лишних действий'
              : 'Download media without extra steps'
          }
          customSubtitle={
            lang === 'ru'
              ? 'Видео, музыка и изображения в доступном оригинальном качестве.'
              : 'Video, music, and images in the best available original quality.'
          }
          customPlaceholder={
            lang === 'ru'
              ? 'Вставьте ссылку на YouTube, YouTube Music или Pinterest...'
              : 'Paste YouTube, YouTube Music, or Pinterest URL...'
          }
        />

        {/* Supported 3 services strip */}
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
          {PLATFORMS.map((platform) => (
            <Link
              key={platform.id}
              to={platform.route}
              className="inline-flex items-center gap-2 rounded-full border border-[#222730] bg-[#101216] px-3.5 py-1.5 text-xs font-medium text-[#C8D0DB] transition-colors hover:border-[#3A4352] hover:text-[#F4F6F8]"
            >
              <PlatformIcon id={platform.id} className="h-3.5 w-3.5 text-[#4C8DFF]" />
              <span>{platform.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* LOCAL TOOLS SUITE */}
      <section className="border-t border-[#1A1E26] pt-12 space-y-6">
        <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[#F4F6F8]">
              {lang === 'ru' ? 'Локальные инструменты обработки' : 'Local media tools'}
            </h2>
            <p className="mt-1 text-sm text-[#9098A6]">
              {lang === 'ru'
                ? 'Конвертация, сжатие, обрезка и пакетная обработка прямо в браузере.'
                : 'Convert, compress, trim, and batch process files right in your browser.'}
            </p>
          </div>

          <div className="w-full lg:max-w-sm">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder={lang === 'ru' ? 'Поиск инструментов...' : 'Search tools...'}
              shortcutHint="⌘K"
            />
          </div>
        </div>

        <div className="flex items-center justify-between gap-3 border-b border-[#1D2129]">
          <div className="flex items-center gap-3.5 sm:gap-5 overflow-x-auto" role="tablist" aria-label="Фильтр инструментов">
            {filters.map((f) => {
              const active = filter === f.value;
              return (
                <button
                  key={f.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(f.value)}
                  className={`relative pb-3 text-[12.5px] sm:text-[13px] font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    active ? 'text-[#F4F6F8]' : 'text-[#9098A6] hover:text-[#F4F6F8]'
                  }`}
                >
                  {f.label}
                  {active && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#4C8DFF]" />}
                </button>
              );
            })}
          </div>
          <span className="hidden sm:inline pb-3 font-[var(--font-mono)] text-[11px] text-[#5F6775] shrink-0">
            {filteredTools.length} {filteredTools.length === 1 ? t.home.toolSingular : t.home.toolPlural}
          </span>
        </div>

        {filteredTools.length === 0 ? (
          <div className="rounded-xl border border-[#222730] bg-[#101216] py-12 text-center px-4">
            <p className="text-sm font-medium text-[#F4F6F8]">
              {t.home.noResults} «{query}».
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

      {/* SUPPORTED SERVICES SUMMARY */}
      <YandexAdBlock blockId={YANDEX_ADS_HOME_BLOCK_ID} minHeight={100} />

      <section className="border-t border-[#1A1E26] pt-10">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          {PLATFORMS.map((platform) => (
            <Link
              key={platform.id}
              to={platform.route}
              className="group flex flex-col justify-between rounded-xl border border-[#222730] bg-[#101216] p-4 transition-colors hover:border-[#374050] hover:bg-[#171A20]"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <PlatformIcon id={platform.id} className="h-4 w-4 text-[#4C8DFF]" />
                  <span className="text-sm font-medium text-[#F4F6F8]">{platform.name}</span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#5F6775] group-hover:translate-x-0.5 group-hover:text-[#F4F6F8] transition-all" />
              </div>
              <p className="mt-2.5 text-xs leading-relaxed text-[#9098A6]">
                {platform.shortSummary}
              </p>
              <span className="mt-3 font-[var(--font-mono)] text-[10.5px] text-[#5F6775]">
                {platform.statusLabel}
              </span>
            </Link>
          ))}
        </div>
      </section>

      {/* PRIVACY STRIP */}
      <section className="grid grid-cols-1 gap-6 border-t border-[#1A1E26] pt-8 sm:grid-cols-3 text-xs">
        <div className="flex items-start gap-3">
          <UserX className="h-4 w-4 text-[#4C8DFF] shrink-0 mt-0.5" strokeWidth={1.7} />
          <div>
            <p className="font-medium text-[#F4F6F8]">{t.home.privacy1Title}</p>
            <p className="mt-0.5 text-[#9098A6]">{t.home.privacy1Desc}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <HardDrive className="h-4 w-4 text-[#4C8DFF] shrink-0 mt-0.5" strokeWidth={1.7} />
          <div>
            <p className="font-medium text-[#F4F6F8]">{t.home.privacy2Title}</p>
            <p className="mt-0.5 text-[#9098A6]">{t.home.privacy2Desc}</p>
          </div>
        </div>
        <div className="flex items-start gap-3">
          <Lock className="h-4 w-4 text-[#4C8DFF] shrink-0 mt-0.5" strokeWidth={1.7} />
          <div>
            <p className="font-medium text-[#F4F6F8]">{t.home.privacy3Title}</p>
            <p className="mt-0.5 text-[#9098A6]">{t.home.privacy3Desc}</p>
          </div>
        </div>
      </section>
    </div>
  );
}
