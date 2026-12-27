import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight } from 'lucide-react';
import { TECHNICAL_GUIDES, SEO_LANDING_PAGES } from '@/data/seoPages';
import { getCanonicalOrigin, useSeo } from '@/lib/seo';
import { YandexAdBlock } from '@/components/ads/YandexAdBlock';
import { YANDEX_ADS_INFO_BLOCK_ID } from '@/config/ads';

export function GuidesPage() {
  const origin = getCanonicalOrigin();
  useSeo({
    title: 'Руководства по видео, аудио и AI Upscaling — VOID Media Tools',
    description: 'Практические инструкции: как выбрать формат видео, MP3 против M4A, конвертация MOV в MP4, сжатие видео и отличие AI Upscaling от обычного ресайза.',
    canonicalPath: '/guides',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Главная', item: `${origin}/` },
        { '@type': 'ListItem', position: 2, name: 'Руководства', item: `${origin}/guides` },
      ],
    },
  });

  return (
    <div className="mx-auto max-w-[960px] px-4 sm:px-6 py-12 sm:py-16 space-y-12">
      <nav aria-label="Хлебные крошки" className="flex items-center gap-1.5 text-xs text-[#5F6775]">
        <Link to="/" className="hover:text-[#C8D0DB] transition-colors">Главная</Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-[#C8D0DB]">Руководства</span>
      </nav>

      <header className="space-y-3 border-b border-[#1E242E] pb-8">
        <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
          База знаний
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          Руководства по работе с медиа
        </h1>
        <p className="text-sm sm:text-base text-[#969DA8]">
          Короткие и технически точные разборы форматов видео, аудио и реального AI-увеличения разрешения.
        </p>
      </header>

      <div className="space-y-6">
        {TECHNICAL_GUIDES.map((article) => (
          <article
            key={article.id}
            id={article.id}
            className="rounded-xl border border-[#222730] bg-[#101216] p-6 space-y-3"
          >
            <h2 className="text-xl font-semibold text-[#F4F6F8]">{article.title}</h2>
            <p className="text-xs font-medium text-[#4C8DFF]">{article.summary}</p>
            <div className="space-y-2 text-sm leading-relaxed text-[#C8D0DB]">
              {article.body.map((para) => (
                <p key={para}>{para}</p>
              ))}
            </div>
            <div className="pt-2">
              <Link
                to={article.linkTo}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4C8DFF] hover:underline"
              >
                <span>{article.linkLabel}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </article>
        ))}
      </div>

      <section className="border-t border-[#1E242E] pt-8 space-y-3">
        <h2 className="font-[var(--font-mono)] text-[11px] uppercase tracking-wider text-[#626B78]">
          Популярные инструменты
        </h2>
        <div className="flex flex-wrap gap-2">
          {SEO_LANDING_PAGES.map((p) => (
            <Link
              key={p.path}
              to={p.path}
              className="rounded-lg border border-[#252B34] bg-[#101216] px-3 py-1.5 text-xs text-[#C8D0DB] hover:border-[#3A4352] hover:text-[#F4F6F8] transition-colors"
            >
              {p.breadcrumbLabel}
            </Link>
          ))}
        </div>
      </section>

      <YandexAdBlock blockId={YANDEX_ADS_INFO_BLOCK_ID} minHeight={90} />
    </div>
  );
}
