import { Suspense, lazy } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, CheckCircle2, ChevronRight } from 'lucide-react';
import type { SeoLandingConfig } from '@/data/seoPages';
import { getCanonicalOrigin, useSeo } from '@/lib/seo';
import { ImportMediaPage } from '@/pages/ImportMediaPage';

const VideoConverterPage = lazy(() =>
  import('@/pages/tools/VideoConverterPage').then((m) => ({ default: m.VideoConverterPage })),
);
const AudioExtractorPage = lazy(() =>
  import('@/pages/tools/AudioExtractorPage').then((m) => ({ default: m.AudioExtractorPage })),
);
const ImageConverterPage = lazy(() =>
  import('@/pages/tools/ImageConverterPage').then((m) => ({ default: m.ImageConverterPage })),
);

function renderRealTool(toolType: SeoLandingConfig['toolType']) {
  switch (toolType) {
    case 'youtube-downloader':
      return (
        <ImportMediaPage
          embedded
          customTitle="Скачать видео с YouTube"
          customSubtitle="Вставьте ссылку YouTube, выберите доступное разрешение и сохраните MP4."
          customPlaceholder="https://www.youtube.com/watch?v=..."
        />
      );
    case 'youtube-to-mp3':
      return (
        <ImportMediaPage
          embedded
          customTitle="YouTube Music в MP3"
          customSubtitle="Только настоящий MP3: 128, 192, 256 или 320 кбит/с."
          customPlaceholder="https://music.youtube.com/watch?v=..."
        />
      );
    case 'pinterest-downloader':
    case 'image-upscaler':
    case 'video-upscaler':
      return (
        <ImportMediaPage
          embedded
          customTitle={
            toolType === 'image-upscaler'
              ? 'AI-улучшение изображений Pinterest'
              : toolType === 'video-upscaler'
                ? 'AI-улучшение видео Pinterest'
                : 'Загрузка с Pinterest'
          }
          customSubtitle="Оригинальные фото и видео Pinterest или AI-улучшение через Real-ESRGAN."
          customPlaceholder="https://www.pinterest.com/pin/..."
        />
      );
    case 'video-converter':
    case 'mov-to-mp4':
      return <VideoConverterPage embedded />;
    case 'mp4-to-mp3':
      return <AudioExtractorPage embedded />;
    case 'image-converter':
      return <ImageConverterPage embedded />;
  }
}

export function SeoLandingPage({ config }: { config: SeoLandingConfig }) {
  const origin = getCanonicalOrigin();

  useSeo({
    title: config.title,
    description: config.description,
    canonicalPath: config.path,
    jsonLd: [
      {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: 'Главная', item: `${origin}/` },
          { '@type': 'ListItem', position: 2, name: config.breadcrumbLabel, item: `${origin}${config.path}` },
        ],
      },
      {
        '@context': 'https://schema.org',
        '@type': 'SoftwareApplication',
        name: config.h1,
        description: config.description,
        url: `${origin}${config.path}`,
        applicationCategory: 'MultimediaApplication',
        operatingSystem: 'Web',
        inLanguage: 'ru',
        offers: {
          '@type': 'Offer',
          price: '0',
          priceCurrency: 'RUB',
        },
      },
      {
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: config.faq.map((item) => ({
          '@type': 'Question',
          name: item.question,
          acceptedAnswer: { '@type': 'Answer', text: item.answer },
        })),
      },
    ],
  });

  return (
    <div className="mx-auto max-w-[1120px] px-4 sm:px-6 pt-8 pb-16 space-y-12">
      <nav aria-label="Хлебные крошки" className="flex items-center gap-1.5 text-xs text-[#5F6775]">
        <Link to="/" className="hover:text-[#C8D0DB] transition-colors">
          Главная
        </Link>
        <ChevronRight className="h-3 w-3" />
        <span className="text-[#C8D0DB]">{config.breadcrumbLabel}</span>
      </nav>

      <header className="max-w-3xl space-y-2.5">
        <h1 className="text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          {config.h1}
        </h1>
        <p className="text-sm sm:text-base leading-relaxed text-[#969DA8]">{config.intro}</p>
      </header>

      {/* Реальный работающий инструмент */}
      <section className="rounded-2xl border border-[#1E242E] bg-[#0B0D10]/50 px-2 sm:px-4">
        <Suspense
          fallback={
            <div className="flex min-h-[220px] items-center justify-center">
              <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#252B34] border-t-[#4C8DFF]" />
            </div>
          }
        >
          {renderRealTool(config.toolType)}
        </Suspense>
      </section>

      {/* Пошаговая инструкция и возможности */}
      <section className="grid grid-cols-1 gap-6 md:grid-cols-2 border-t border-[#1A1E26] pt-10">
        <div className="rounded-xl border border-[#222730] bg-[#101216] p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#F4F6F8]">Как пользоваться</h2>
          <ol className="space-y-2.5 text-sm leading-relaxed text-[#C8D0DB]">
            {config.steps.map((step, i) => (
              <li key={step} className="flex items-start gap-3">
                <span className="mt-0.5 inline-flex h-5 w-5 shrink-0 items-center justify-center rounded-full border border-[#2B3340] bg-[#151920] font-[var(--font-mono)] text-[11px] text-[#4C8DFF]">
                  {i + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
        </div>

        <div className="rounded-xl border border-[#222730] bg-[#101216] p-6 space-y-4">
          <h2 className="text-lg font-semibold text-[#F4F6F8]">Особенности</h2>
          <ul className="space-y-2.5 text-sm leading-relaxed text-[#C8D0DB]">
            {config.features.map((feat) => (
              <li key={feat} className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#4C8DFF]" />
                <span>{feat}</span>
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* FAQ */}
      <section className="space-y-4 border-t border-[#1A1E26] pt-10">
        <h2 className="text-xl font-semibold text-[#F4F6F8]">Частые вопросы</h2>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          {config.faq.map((item) => (
            <div key={item.question} className="rounded-xl border border-[#222730] bg-[#101216] p-5">
              <h3 className="text-sm font-medium text-[#F4F6F8]">{item.question}</h3>
              <p className="mt-2 text-xs leading-relaxed text-[#969DA8]">{item.answer}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Связанные инструменты */}
      <section className="space-y-3 border-t border-[#1A1E26] pt-8">
        <h2 className="font-[var(--font-mono)] text-[11px] uppercase tracking-wider text-[#626B78]">
          Связанные инструменты
        </h2>
        <div className="flex flex-wrap gap-2.5">
          {config.related.map((rel) => (
            <Link
              key={rel.to}
              to={rel.to}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#252B34] bg-[#101216] px-3.5 py-2 text-xs font-medium text-[#C8D0DB] hover:border-[#3A4352] hover:text-[#F4F6F8] transition-colors"
            >
              <span>{rel.label}</span>
              <ArrowRight className="h-3.5 w-3.5 text-[#4C8DFF]" />
            </Link>
          ))}
        </div>
      </section>
    </div>
  );
}
