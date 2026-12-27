import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PLATFORMS, type PlatformInfo } from '@/data/platforms';
import { TOOLS } from '@/data/tools';
import { useI18n } from '@/i18n/I18nContext';
import { TOOL_TRANSLATIONS } from '@/i18n/translations';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { ToolIcon } from '@/components/ui/ToolIcon';
import { ImportMediaPage } from '@/pages/ImportMediaPage';

const PLATFORM_TOOL_CONFIG: Record<
  PlatformInfo['id'],
  {
    enTitle: string;
    ruTitle: string;
    enSubtitle: string;
    ruSubtitle: string;
    enPlaceholder: string;
    ruPlaceholder: string;
  }
> = {
  youtube: {
    enTitle: 'YouTube Video Downloader',
    ruTitle: 'Загрузка видео с YouTube',
    enSubtitle: 'Analyze real available formats and download via the VOID yt-dlp engine.',
    ruSubtitle: 'Анализ реальных форматов и скачивание через движок VOID yt-dlp.',
    enPlaceholder: 'Paste YouTube video URL here...',
    ruPlaceholder: 'Вставьте ссылку на видео YouTube...',
  },
  'youtube-music': {
    enTitle: 'YouTube Music Downloader',
    ruTitle: 'Загрузка из YouTube Music',
    enSubtitle: 'Analyze tracks and download available audio formats via the VOID yt-dlp engine.',
    ruSubtitle: 'Анализ треков и скачивание доступных аудиоформатов через yt-dlp.',
    enPlaceholder: 'Paste YouTube Music URL here...',
    ruPlaceholder: 'Вставьте ссылку YouTube Music...',
  },
  pinterest: {
    enTitle: 'Pinterest Media Downloader',
    ruTitle: 'Загрузка медиа с Pinterest',
    enSubtitle: 'Analyze Pin links or direct CDN media URLs and download in original quality.',
    ruSubtitle: 'Анализ пинов и прямых ссылок CDN в оригинальном качестве.',
    enPlaceholder: 'Paste Pinterest or direct CDN URL here...',
    ruPlaceholder: 'Вставьте ссылку Pinterest или прямой URL...',
  },
  instagram: {
    enTitle: 'Instagram Media Downloader',
    ruTitle: 'Загрузка медиа с Instagram',
    enSubtitle: 'Analyze public Instagram links via yt-dlp or import your exported files.',
    ruSubtitle: 'Анализ публичных ссылок Instagram через yt-dlp или импорт архива.',
    enPlaceholder: 'Paste Instagram post or Reel URL here...',
    ruPlaceholder: 'Вставьте ссылку на пост или Reel Instagram...',
  },
  facebook: {
    enTitle: 'Facebook Video Downloader',
    ruTitle: 'Загрузка видео с Facebook',
    enSubtitle: 'Analyze public Facebook video links via yt-dlp or import your exported files.',
    ruSubtitle: 'Анализ публичных видео Facebook через yt-dlp или импорт архива.',
    enPlaceholder: 'Paste Facebook video URL here...',
    ruPlaceholder: 'Вставьте ссылку на видео Facebook...',
  },
};

export function PlatformPage({ platformId }: { platformId: PlatformInfo['id'] }) {
  const { lang } = useI18n();
  const platform = PLATFORMS.find((p) => p.id === platformId) ?? PLATFORMS[0];
  const cfg = PLATFORM_TOOL_CONFIG[platform.id];
  const recommended = TOOLS.filter((tool) => platform.recommendedTools.includes(tool.id));

  return (
    <div className="mx-auto max-w-[780px] px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <nav
        aria-label="Platform tools"
        className="flex items-center justify-center gap-1 overflow-x-auto border-b border-[#1D2129] pb-px"
      >
        {PLATFORMS.map((p) => {
          const active = p.id === platform.id;
          return (
            <Link
              key={p.id}
              to={p.route}
              className={`relative inline-flex items-center gap-2 px-3 pb-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
                active ? 'text-[#F2F4F7]' : 'text-[#9098A6] hover:text-[#F2F4F7]'
              }`}
            >
              <PlatformIcon id={p.id} className="h-3.5 w-3.5" />
              <span>{p.name}</span>
              {active && <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#4C8DFF]" />}
            </Link>
          );
        })}
      </nav>

      {/* Shared real yt-dlp + DirectMedia downloader pipeline */}
      <ImportMediaPage
        key={platform.id}
        embedded
        customTitle={lang === 'ru' ? cfg.ruTitle : cfg.enTitle}
        customSubtitle={lang === 'ru' ? cfg.ruSubtitle : cfg.enSubtitle}
        customPlaceholder={lang === 'ru' ? cfg.ruPlaceholder : cfg.enPlaceholder}
      />

      {/* Compact compatible local tools */}
      <section className="pt-2 space-y-3 border-t border-[#1D2129]">
        <h2 className="pt-4 text-xs font-medium uppercase tracking-[0.1em] text-[#5F6775]">
          {lang === 'ru'
            ? `Совместимые локальные инструменты для ${platform.name}`
            : `Compatible local tools for ${platform.name}`}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {recommended.map((tool) => {
            const loc = lang === 'ru' ? TOOL_TRANSLATIONS[tool.id] : undefined;
            return (
              <Link
                key={tool.id}
                to={tool.route}
                className="group flex items-center justify-between gap-2.5 rounded-lg border border-[#222730] bg-[#0F1115] px-3.5 py-3 transition-colors hover:border-[#374050] hover:bg-[#13161C]"
              >
                <div className="flex items-center gap-2.5 min-w-0">
                  <ToolIcon name={tool.icon} className="h-4 w-4 text-[#9098A6] group-hover:text-[#4C8DFF] shrink-0" />
                  <span className="truncate text-[13px] font-medium text-[#F2F4F7]">
                    {loc?.name ?? tool.name}
                  </span>
                </div>
                <ArrowRight className="h-3.5 w-3.5 text-[#5F6775] group-hover:translate-x-0.5 group-hover:text-[#F2F4F7] shrink-0 transition-all" />
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}
