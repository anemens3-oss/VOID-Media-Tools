import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { PLATFORMS } from '@/data/platforms';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { useSeo } from '@/lib/seo';

export function SocialHubPage() {
  useSeo({
    title: 'Поддерживаемые сервисы — VOID Media Tools',
    description: 'Загрузка медиа из YouTube, YouTube Music и Pinterest через единый движок yt-dlp.',
    canonicalPath: '/social',
  });

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 py-10 sm:py-14">
      <nav aria-label="Хлебные крошки" className="flex items-center gap-1.5 text-xs text-[#5F6775]">
        <Link to="/" className="hover:text-[#C8D0DB] transition-colors">
          Главная
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#C8D0DB]">Сервисы</span>
      </nav>

      <header className="mt-6 max-w-2xl">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          Поддерживаемые сервисы
        </h1>
        <p className="mt-2.5 text-sm sm:text-base text-[#9098A6]">
          Единый движок анализа и загрузки для YouTube, YouTube Music и Pinterest.
        </p>
      </header>

      <div className="mt-8 grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        {PLATFORMS.map((platform) => (
          <Link
            key={platform.id}
            to={platform.route}
            className="group flex flex-col justify-between rounded-xl border border-[#222730] bg-[#101216] p-5 transition-colors hover:border-[#3A4352] hover:bg-[#171A20]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#252B36] bg-[#171A20] text-[#4C8DFF]">
                  <PlatformIcon id={platform.id} className="h-5 w-5" />
                </span>
                <ArrowRight className="h-4 w-4 text-[#5F6775] transition-transform group-hover:translate-x-0.5 group-hover:text-[#F4F6F8]" />
              </div>
              <h2 className="mt-4 text-lg font-medium text-[#F4F6F8]">{platform.name}</h2>
              <p className="mt-1.5 text-xs leading-relaxed text-[#9098A6]">{platform.shortSummary}</p>
            </div>
            <div className="mt-5 pt-3 border-t border-[#1A1E26] flex items-center justify-between">
              <span className="font-[var(--font-mono)] text-[10.5px] text-[#9098A6]">
                {platform.statusLabel}
              </span>
              <span className="text-xs text-[#4C8DFF]">Открыть</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
