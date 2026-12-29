import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  CheckCircle2,
  Film,
  Image as ImageIcon,
  Maximize2,
  Minimize2,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Zap,
} from 'lucide-react';
import { TOOLS, type ToolCategory } from '@/data/tools';
import { useI18n } from '@/i18n/I18nContext';
import { TOOL_TRANSLATIONS } from '@/i18n/translations';
import { YandexAdBlock } from '@/components/ads/YandexAdBlock';
import { YANDEX_ADS_HOME_BLOCK_ID } from '@/config/ads';
import { useSeo, getCanonicalOrigin } from '@/lib/seo';

type FilterValue = 'all' | ToolCategory;

const POPULAR_TOOLS = [
  {
    to: '/images/converter',
    icon: RefreshCw,
    titleRu: 'PNG в JPG',
    titleEn: 'PNG to JPG',
    descRu: 'Быстрая конвертация с настройкой качества.',
    descEn: 'Convert PNG images to JPG with quality control.',
    badge: 'PNG → JPG',
  },
  {
    to: '/images/converter',
    icon: ImageIcon,
    titleRu: 'JPG в PNG',
    titleEn: 'JPG to PNG',
    descRu: 'Преобразование фото в формат без потерь.',
    descEn: 'Convert JPG photos to lossless PNG.',
    badge: 'JPG → PNG',
  },
  {
    to: '/images/converter',
    icon: Sparkles,
    titleRu: 'WEBP в PNG',
    titleEn: 'WEBP to PNG',
    descRu: 'Откройте и сохраните WEBP как PNG.',
    descEn: 'Turn WEBP graphics into universal PNG.',
    badge: 'WEBP → PNG',
  },
  {
    to: '/images/compressor',
    icon: Minimize2,
    titleRu: 'Сжать изображение',
    titleEn: 'Compress Image',
    descRu: 'Уменьшите вес фото прямо в браузере.',
    descEn: 'Reduce file size right in your browser.',
    badge: 'JPG / WEBP',
  },
  {
    to: '/images/resizer',
    icon: Maximize2,
    titleRu: 'Изменить размер',
    titleEn: 'Resize Image',
    descRu: 'Точные пиксели и сохранение пропорций.',
    descEn: 'Set exact dimensions with aspect lock.',
    badge: 'WIDTH × HEIGHT',
  },
  {
    to: '/video/converter',
    icon: Film,
    titleRu: 'MP4 в WEBM',
    titleEn: 'MP4 to WEBM',
    descRu: 'Лёгкий видеоформат для веба.',
    descEn: 'Optimize MP4 video for web playback.',
    badge: 'MP4 → WEBM',
  },
  {
    to: '/video/converter',
    icon: RefreshCw,
    titleRu: 'MOV в MP4',
    titleEn: 'MOV to MP4',
    descRu: 'Совместимое видео для всех устройств.',
    descEn: 'Convert iPhone MOV clips to MP4.',
    badge: 'MOV → MP4',
  },
  {
    to: '/video/compressor',
    icon: Minimize2,
    titleRu: 'Сжать видео',
    titleEn: 'Compress Video',
    descRu: 'Уменьшите размер ролика перед отправкой.',
    descEn: 'Shrink video size for easy sharing.',
    badge: 'MP4 / WEBM',
  },
];

export function HomePage() {
  const { lang } = useI18n();
  const origin = getCanonicalOrigin();

  useSeo({
    title:
      lang === 'ru'
        ? 'VOID Media Tools — Все инструменты для изображений и видео'
        : 'VOID Media Tools — All Tools for Your Images and Videos',
    description:
      lang === 'ru'
        ? 'Конвертируйте, сжимайте и редактируйте изображения и видео прямо в браузере. Быстро, просто и без регистрации.'
        : 'Convert, compress, and edit images and videos directly in your browser. Fast, simple, and no account required.',
    canonicalPath: '/',
    jsonLd: {
      '@context': 'https://schema.org',
      '@type': 'WebSite',
      name: 'VOID Media Tools',
      url: `${origin}/`,
      inLanguage: lang,
    },
  });

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterValue>('all');

  const filters: Array<{ value: FilterValue; label: string }> = [
    { value: 'all', label: lang === 'ru' ? 'Все инструменты' : 'All Tools' },
    { value: 'images', label: lang === 'ru' ? 'Изображения' : 'Images' },
    { value: 'video', label: lang === 'ru' ? 'Видео' : 'Video' },
    { value: 'audio', label: lang === 'ru' ? 'Аудио' : 'Audio' },
  ];

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      if (tool.id === 'video-downloader' || tool.id === 'image-downloader') return false;
      const matchesCat = filter === 'all' || tool.category === filter;
      if (!matchesCat) return false;
      if (!q) return true;
      const ru = TOOL_TRANSLATIONS[tool.id];
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        (ru?.name.toLowerCase().includes(q) ?? false) ||
        (ru?.description.toLowerCase().includes(q) ?? false) ||
        tool.formats.some((f) => f.toLowerCase().includes(q)) ||
        tool.keywords.some((k) => k.includes(q))
      );
    });
  }, [query, filter]);

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 pt-12 pb-20 space-y-16">
      {/* HERO */}
      <section className="mx-auto max-w-[760px] text-center space-y-6 animate-void-fade-up">
        <div className="inline-flex items-center gap-2 rounded-full border border-[var(--void-border)] bg-[var(--void-surface)] px-3 py-1 text-xs font-medium text-[var(--void-fg-secondary)] shadow-xs">
          <Zap className="h-3.5 w-3.5 text-[var(--void-accent)]" />
          <span>
            {lang === 'ru' ? 'Онлайн-инструменты без регистрации' : 'Online tools with no signup'}
          </span>
        </div>

        <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[var(--void-fg)] leading-[1.12]">
          {lang === 'ru'
            ? 'Все инструменты для ваших медиафайлов'
            : 'All tools for your media files'}
        </h1>

        <p className="mx-auto max-w-[600px] text-base sm:text-lg text-[var(--void-fg-secondary)] leading-relaxed">
          {lang === 'ru'
            ? 'Конвертируйте, сжимайте и редактируйте изображения и видео прямо в браузере. Быстро, просто и без лишних действий.'
            : 'Convert, compress, and edit images and videos directly in your browser. Fast, simple, and hassle-free.'}
        </p>

        {/* Search + CTA */}
        <div className="mx-auto flex max-w-[560px] flex-col sm:flex-row gap-2.5 pt-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[var(--void-fg-muted)]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                lang === 'ru'
                  ? 'Найти инструмент (PNG, JPG, MP4, сжатие...)'
                  : 'Search tools (PNG, JPG, MP4, compress...)'
              }
              className="h-11 w-full rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] pl-10 pr-4 text-sm text-[var(--void-fg)] placeholder:text-[var(--void-fg-muted)] shadow-xs focus:border-[var(--void-accent)] focus:outline-none focus:ring-2 focus:ring-[var(--void-accent)]/20"
            />
          </div>
          <a
            href="#catalog"
            className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-[var(--void-accent)] px-5 text-sm font-medium text-white shadow-xs transition-colors hover:bg-[var(--void-accent-hover)] shrink-0"
          >
            <span>{lang === 'ru' ? 'Выбрать инструмент' : 'Browse tools'}</span>
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>

        {/* Honest feature pills */}
        <div className="flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pt-2 text-xs text-[var(--void-fg-secondary)]">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-3.5 w-3.5 text-[var(--void-accent)]" />
            {lang === 'ru' ? 'Локальная обработка в браузере' : 'Local browser processing'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--void-accent)]" />
            {lang === 'ru' ? 'Популярные форматы фото и видео' : 'Popular image & video formats'}
          </span>
          <span className="inline-flex items-center gap-1.5">
            <CheckCircle2 className="h-3.5 w-3.5 text-[var(--void-accent)]" />
            {lang === 'ru' ? 'Бесплатно и без аккаунта' : 'Free, no account required'}
          </span>
        </div>
      </section>

      {/* POPULAR TOOLS */}
      <section className="space-y-5">
        <div className="flex items-end justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--void-fg)]">
              {lang === 'ru' ? 'Популярные инструменты' : 'Popular tools'}
            </h2>
            <p className="mt-1 text-sm text-[var(--void-fg-secondary)]">
              {lang === 'ru'
                ? 'Самые востребованные операции с изображениями и видео.'
                : 'Most used image and video workflows.'}
            </p>
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
          {POPULAR_TOOLS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.titleEn}
                to={item.to}
                className="group flex flex-col justify-between rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-4 shadow-xs transition-all hover:border-[var(--void-accent)]/40 hover:shadow-md"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[var(--void-accent-soft)] text-[var(--void-accent)]">
                      <Icon className="h-4.5 w-4.5" />
                    </div>
                    <span className="rounded-md bg-[var(--void-surface-muted)] px-2 py-0.5 font-[var(--font-mono)] text-[10px] font-medium text-[var(--void-fg-muted)]">
                      {item.badge}
                    </span>
                  </div>
                  <div>
                    <h3 className="text-[15px] font-semibold text-[var(--void-fg)] group-hover:text-[var(--void-accent)] transition-colors">
                      {lang === 'ru' ? item.titleRu : item.titleEn}
                    </h3>
                    <p className="mt-1 text-xs leading-relaxed text-[var(--void-fg-secondary)]">
                      {lang === 'ru' ? item.descRu : item.descEn}
                    </p>
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      <YandexAdBlock blockId={YANDEX_ADS_HOME_BLOCK_ID} minHeight={90} />

      {/* FULL CATALOG */}
      <section id="catalog" className="scroll-mt-20 space-y-6">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl sm:text-2xl font-semibold tracking-[-0.02em] text-[var(--void-fg)]">
              {lang === 'ru' ? 'Каталог инструментов' : 'All tools catalog'}
            </h2>
            <p className="mt-1 text-sm text-[var(--void-fg-secondary)]">
              {lang === 'ru'
                ? `Показано инструментов: ${filteredTools.length}`
                : `Showing ${filteredTools.length} tools`}
            </p>
          </div>

          <div className="flex flex-wrap gap-1.5">
            {filters.map((f) => {
              const active = filter === f.value;
              return (
                <button
                  key={f.value}
                  type="button"
                  onClick={() => setFilter(f.value)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                    active
                      ? 'bg-[var(--void-accent)] text-white'
                      : 'border border-[var(--void-border)] bg-[var(--void-surface)] text-[var(--void-fg-secondary)] hover:text-[var(--void-fg)]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
          {filteredTools.map((tool) => {
            const ru = TOOL_TRANSLATIONS[tool.id];
            const name = lang === 'ru' && ru ? ru.name : tool.name;
            const desc = lang === 'ru' && ru ? ru.description : tool.description;
            return (
              <Link
                key={tool.id}
                to={tool.route}
                className="group flex flex-col justify-between rounded-xl border border-[var(--void-border)] bg-[var(--void-surface)] p-4 shadow-xs transition-all hover:border-[var(--void-accent)]/40 hover:shadow-md"
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-[var(--void-fg)] group-hover:text-[var(--void-accent)] transition-colors">
                      {name}
                    </h3>
                    <span className="shrink-0 rounded-md bg-[var(--void-surface-muted)] px-2 py-0.5 font-[var(--font-mono)] text-[10px] text-[var(--void-fg-muted)]">
                      {tool.category}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-[var(--void-fg-secondary)]">
                    {desc}
                  </p>
                </div>
                <div className="mt-3 flex items-center justify-between text-xs font-medium text-[var(--void-accent)]">
                  <span>{lang === 'ru' ? 'Открыть инструмент' : 'Open tool'}</span>
                  <ArrowRight className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5" />
                </div>
              </Link>
            );
          })}
        </div>
      </section>

      {/* HOW IT WORKS */}
      <section className="rounded-2xl border border-[var(--void-border)] bg-[var(--void-surface)] p-6 sm:p-8 space-y-6">
        <h2 className="text-xl font-semibold tracking-[-0.02em] text-[var(--void-fg)]">
          {lang === 'ru' ? 'Как работает VOID Media Tools' : 'How VOID Media Tools works'}
        </h2>
        <div className="grid gap-6 sm:grid-cols-3">
          {[
            {
              step: '01',
              titleRu: 'Выберите файл',
              titleEn: 'Choose a file',
              descRu: 'Перетащите изображение, видео или аудио с вашего устройства.',
              descEn: 'Drag and drop an image, video, or audio file from your device.',
            },
            {
              step: '02',
              titleRu: 'Настройте результат',
              titleEn: 'Adjust settings',
              descRu: 'Укажите нужный формат, качество, разрешение или отрезок.',
              descEn: 'Pick output format, quality, dimensions, or clip range.',
            },
            {
              step: '03',
              titleRu: 'Скачайте готовый файл',
              titleEn: 'Download the result',
              descRu: 'Сохраните результат за секунды без регистрации и водяных знаков.',
              descEn: 'Save your processed file in seconds with no watermarks.',
            },
          ].map((s) => (
            <div key={s.step} className="space-y-2">
              <span className="font-[var(--font-mono)] text-xs font-semibold text-[var(--void-accent)]">
                {s.step}
              </span>
              <h3 className="text-sm font-semibold text-[var(--void-fg)]">
                {lang === 'ru' ? s.titleRu : s.titleEn}
              </h3>
              <p className="text-xs leading-relaxed text-[var(--void-fg-secondary)]">
                {lang === 'ru' ? s.descRu : s.descEn}
              </p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
