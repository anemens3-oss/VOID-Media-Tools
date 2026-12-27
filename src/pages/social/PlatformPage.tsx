import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import { PLATFORMS, type PlatformInfo } from '@/data/platforms';
import { TOOLS } from '@/data/tools';
import { TOOL_TRANSLATIONS } from '@/i18n/translations';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { ToolIcon } from '@/components/ui/ToolIcon';
import { ImportMediaPage } from '@/pages/ImportMediaPage';

const PLATFORM_CONFIG: Record<
  PlatformInfo['id'],
  { title: string; subtitle: string; placeholder: string }
> = {
  youtube: {
    title: 'Загрузка с YouTube',
    subtitle: 'Вставьте ссылку на видео, Shorts или плейлист для анализа форматов.',
    placeholder: 'Вставьте ссылку на видео YouTube...',
  },
  'youtube-music': {
    title: 'Загрузка из YouTube Music',
    subtitle: 'Вставьте ссылку на трек или плейлист, чтобы получить доступные аудиоформаты.',
    placeholder: 'Вставьте ссылку YouTube Music...',
  },
  pinterest: {
    title: 'Загрузка с Pinterest',
    subtitle: 'Вставьте ссылку на пин или прямой URL изображения/видео в оригинальном качестве.',
    placeholder: 'Вставьте ссылку Pinterest или прямой URL...',
  },
};

export function PlatformPage({ platformId }: { platformId: PlatformInfo['id'] }) {
  const platform = PLATFORMS.find((p) => p.id === platformId) ?? PLATFORMS[0];
  const cfg = PLATFORM_CONFIG[platform.id];
  const recommended = TOOLS.filter((tool) => platform.recommendedTools.includes(tool.id));

  return (
    <div className="mx-auto max-w-[780px] px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      <nav
        aria-label="Поддерживаемые сервисы"
        className="flex items-center justify-center gap-1 overflow-x-auto border-b border-[#1D2129] pb-px"
      >
        {PLATFORMS.map((p) => {
          const active = p.id === platform.id;
          return (
            <Link
              key={p.id}
              to={p.route}
              className={`relative inline-flex items-center gap-2 px-3.5 pb-3 text-[13px] font-medium whitespace-nowrap transition-colors ${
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

      <ImportMediaPage
        key={platform.id}
        embedded
        customTitle={cfg.title}
        customSubtitle={cfg.subtitle}
        customPlaceholder={cfg.placeholder}
      />

      <section className="pt-2 space-y-3 border-t border-[#1D2129]">
        <h2 className="pt-4 text-xs font-medium uppercase tracking-[0.1em] text-[#5F6775]">
          Полезные инструменты для {platform.name}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
          {recommended.map((tool) => {
            const loc = TOOL_TRANSLATIONS[tool.id];
            return (
              <Link
                key={tool.id}
                to={tool.route}
                className="group flex items-center justify-between gap-2.5 rounded-lg border border-[#222730] bg-[#101216] px-3.5 py-3 transition-colors hover:border-[#374050] hover:bg-[#171A20]"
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
