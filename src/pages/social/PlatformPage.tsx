import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Info,
  Link2,
  Search,
  Upload,
} from 'lucide-react';
import { PLATFORMS, type PlatformInfo } from '@/data/platforms';
import { TOOLS } from '@/data/tools';
import { useI18n } from '@/i18n/I18nContext';
import { TOOL_TRANSLATIONS } from '@/i18n/translations';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { ToolIcon } from '@/components/ui/ToolIcon';
import { Button } from '@/components/ui/Button';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { analyzeMediaUrl, type UrlAnalysis } from '@/lib/urlAnalyzer';
import { extractFilenameFromUrl } from '@/lib/urlCheck';
import { triggerBlobDownload } from '@/lib/files';
import { useSeo } from '@/lib/seo';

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
    enSubtitle: 'Import and process media from supported sources.',
    ruSubtitle: 'Импортируйте и обрабатывайте медиа из поддерживаемых источников.',
    enPlaceholder: 'Paste YouTube video URL here...',
    ruPlaceholder: 'Вставьте ссылку на видео YouTube...',
  },
  'youtube-music': {
    enTitle: 'YouTube Music Importer',
    ruTitle: 'Импорт YouTube Music',
    enSubtitle: 'Import and process audio from supported sources.',
    ruSubtitle: 'Импортируйте и обрабатывайте аудио из поддерживаемых источников.',
    enPlaceholder: 'Paste YouTube Music URL here...',
    ruPlaceholder: 'Вставьте ссылку YouTube Music...',
  },
  pinterest: {
    enTitle: 'Pinterest Media Downloader',
    ruTitle: 'Загрузка медиа с Pinterest',
    enSubtitle: 'Analyze a Pin link or fetch a permitted direct CDN image/video URL.',
    ruSubtitle: 'Проверьте ссылку на пин или скачайте разрешённый прямой файл.',
    enPlaceholder: 'Paste Pinterest or direct CDN URL here...',
    ruPlaceholder: 'Вставьте ссылку Pinterest или прямой URL файла...',
  },
  instagram: {
    enTitle: 'Instagram Media Importer',
    ruTitle: 'Импорт медиа с Instagram',
    enSubtitle: 'Analyze Instagram links or process your exported photos and Reels.',
    ruSubtitle: 'Проверьте ссылку Instagram или обработайте свои экспортированные файлы.',
    enPlaceholder: 'Paste Instagram post or Reel URL here...',
    ruPlaceholder: 'Вставьте ссылку на пост или Reel Instagram...',
  },
  facebook: {
    enTitle: 'Facebook Video Importer',
    ruTitle: 'Импорт видео с Facebook',
    enSubtitle: 'Analyze Facebook video links or process your exported media locally.',
    ruSubtitle: 'Проверьте ссылку Facebook или обработайте свои видео локально.',
    enPlaceholder: 'Paste Facebook video URL here...',
    ruPlaceholder: 'Вставьте ссылку на видео Facebook...',
  },
};

export function PlatformPage({ platformId }: { platformId: PlatformInfo['id'] }) {
  const { lang } = useI18n();
  const navigate = useNavigate();
  const platform = PLATFORMS.find((p) => p.id === platformId) ?? PLATFORMS[0];
  const cfg = PLATFORM_TOOL_CONFIG[platform.id];
  const recommended = TOOLS.filter((tool) => platform.recommendedTools.includes(tool.id));

  const title = lang === 'ru' ? cfg.ruTitle : cfg.enTitle;
  const subtitle = lang === 'ru' ? cfg.ruSubtitle : cfg.enSubtitle;
  const placeholder = lang === 'ru' ? cfg.ruPlaceholder : cfg.enPlaceholder;

  useSeo({
    title: cfg.enTitle,
    description: cfg.enSubtitle,
    canonicalPath: platform.route,
  });

  const [urlInput, setUrlInput] = useState('');
  const [analysis, setAnalysis] = useState<UrlAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [indeterminate, setIndeterminate] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    fileName: string;
    kind: 'video' | 'audio' | 'image' | 'unknown';
  } | null>(null);

  // Reset state when switching platforms
  useEffect(() => {
    abortRef.current?.abort();
    if (result?.url) URL.revokeObjectURL(result.url);
    setUrlInput('');
    setAnalysis(null);
    setError(null);
    setResult(null);
    setDownloading(false);
    setProgress(0);
  }, [platformId]);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
      abortRef.current?.abort();
    };
  }, [result?.url]);

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);

    const out = analyzeMediaUrl(urlInput);
    if (!out.valid) {
      setAnalysis(null);
      setError(out.error ?? (lang === 'ru' ? 'Некорректная ссылка.' : 'Invalid URL.'));
      return;
    }
    setAnalysis(out);
  };

  const handleDirectDownload = async () => {
    if (!analysis?.url) return;
    setError(null);
    setDownloading(true);
    setProgress(0);
    setIndeterminate(false);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(analysis.url.toString(), { signal: controller.signal });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(`Access denied (HTTP ${response.status}).`);
        }
        if (response.status === 404 || response.status === 410) {
          throw new Error(`File not found or expired (HTTP ${response.status}).`);
        }
        throw new Error(`Server responded with HTTP ${response.status}.`);
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        throw new Error(
          lang === 'ru'
            ? 'По этой ссылке вернулась HTML-страница, а не прямой медиафайл.'
            : 'This URL returned an HTML webpage instead of a direct media file.',
        );
      }

      const totalHeader = response.headers.get('content-length');
      const totalBytes = totalHeader ? Number(totalHeader) : 0;
      let blob: Blob;

      if (response.body && totalBytes > 0) {
        const reader = response.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(new Uint8Array(value));
            received += value.length;
            setProgress(Math.min(99, Math.round((received / totalBytes) * 100)));
          }
        }
        blob = new Blob(chunks, { type: contentType.split(';')[0] || 'application/octet-stream' });
      } else {
        setIndeterminate(true);
        blob = await response.blob();
      }

      if (blob.size === 0) throw new Error('Server returned an empty file (0 bytes).');
      setProgress(100);

      const kind: 'video' | 'audio' | 'image' | 'unknown' = contentType.startsWith('video/')
        ? 'video'
        : contentType.startsWith('audio/')
          ? 'audio'
          : contentType.startsWith('image/')
            ? 'image'
            : analysis.mediaKind;

      const ext =
        analysis.extension ||
        (contentType.includes('webm')
          ? 'webm'
          : contentType.includes('mp4')
            ? 'mp4'
            : contentType.includes('mpeg')
              ? 'mp3'
              : contentType.includes('wav')
                ? 'wav'
                : contentType.includes('webp')
                  ? 'webp'
                  : contentType.includes('png')
                    ? 'png'
                    : 'bin');

      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: extractFilenameFromUrl(analysis.url, ext),
        kind,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError(lang === 'ru' ? 'Загрузка отменена.' : 'Download cancelled.');
      } else if (err instanceof TypeError) {
        setError(
          lang === 'ru'
            ? 'Сервер заблокировал прямое скачивание через CORS. Откройте ссылку в новой вкладке и сохраните файл через браузер.'
            : 'Remote server blocked direct browser access via CORS. Open the URL in a new tab to save it if permitted.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Unable to fetch this URL.');
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleLocalPick = (file: File) => {
    if (file.type.startsWith('audio/')) navigate('/audio/converter');
    else if (file.type.startsWith('image/')) navigate('/images/converter');
    else navigate('/video/converter');
  };

  return (
    <div className="mx-auto max-w-[920px] px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      {/* Shared platform switcher tabs */}
      <nav
        aria-label="Platform tools"
        className="flex items-center gap-1 overflow-x-auto border-b border-[#1D2129] pb-px"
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
              {active && (
                <span className="absolute inset-x-0 bottom-0 h-[2px] bg-[#4C8DFF]" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* Tool-first header */}
      <header className="space-y-1.5">
        <div className="flex items-center gap-3">
          <h1 className="text-2xl sm:text-[32px] font-semibold tracking-[-0.028em] text-[#F2F4F7]">
            {title}
          </h1>
        </div>
        <p className="text-sm text-[#9098A6]">{subtitle}</p>
      </header>

      {/* PRIMARY URL INPUT — Main visual focus */}
      <form
        onSubmit={handleAnalyze}
        className="rounded-xl border border-[#262C36] bg-[#0F1115] p-3.5 sm:p-4"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F6775]" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setError(null);
              }}
              placeholder={placeholder}
              aria-label={placeholder}
              className="h-12 w-full rounded-lg border border-[#262C36] bg-[#14171D] pl-10 pr-4 text-[14px] text-[#F2F4F7] placeholder-[#5F6775] transition-colors focus:border-[#4C8DFF] focus:outline-none focus:ring-2 focus:ring-[#4C8DFF]/15"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="h-12 px-6 shrink-0"
            iconLeft={<Search className="h-4 w-4" />}
          >
            {lang === 'ru' ? 'Проверить' : 'Analyze link'}
          </Button>
        </div>

        <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5F6775]">
          <span>
            {lang === 'ru'
              ? 'Поддерживаются разрешённые прямые ссылки (.mp4, .webm, .mp3, .jpg, .png, .webp) и импорт своих файлов.'
              : 'Supports permitted direct URLs (.mp4, .webm, .mp3, .jpg, .png, .webp) and local file import.'}
          </span>
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-[#C8D0DB] hover:text-[#F2F4F7] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[#4C8DFF]" />
            {lang === 'ru' ? 'Выбрать свой файл' : 'Import own file'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="video/*,audio/*,image/*"
            className="hidden"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) handleLocalPick(f);
              e.target.value = '';
            }}
          />
        </div>
      </form>

      {/* Error state */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-xl border border-[#3E1D22] bg-[#180E10] px-4 py-3 text-[13px] text-[#FCA5A5]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
            <p className="leading-relaxed">{error}</p>
          </div>
          {analysis?.url && error.includes('CORS') && (
            <a
              href={analysis.url.toString()}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#4C8DFF] hover:underline"
            >
              {lang === 'ru' ? 'Открыть ссылку в новой вкладке' : 'Open direct URL in new tab'}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Analysis Result States */}
      {analysis && !result && (
        <section className="rounded-xl border border-[#222730] bg-[#0F1115] overflow-hidden animate-void-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1E26] px-4 py-3">
            <div className="flex items-center gap-2.5">
              {analysis.status === 'direct-ready' ? (
                <CheckCircle2 className="h-4 w-4 text-[#6EE7B7]" />
              ) : (
                <Info className="h-4 w-4 text-[#4C8DFF]" />
              )}
              <span className="text-sm font-medium text-[#F2F4F7]">{analysis.sourceName}</span>
              {analysis.domain && analysis.domain !== analysis.sourceName && (
                <span className="font-[var(--font-mono)] text-xs text-[#5F6775]">
                  {analysis.domain}
                </span>
              )}
            </div>
            <span
              className={`rounded-md border px-2 py-0.5 font-[var(--font-mono)] text-[10.5px] ${
                analysis.status === 'direct-ready'
                  ? 'border-[#1E3A2A] bg-[#0E1B13] text-[#6EE7B7]'
                  : 'border-[#252B36] bg-[#14171D] text-[#C8D0DB]'
              }`}
            >
              {analysis.status === 'direct-ready'
                ? lang === 'ru'
                  ? 'Прямое скачивание доступно'
                  : 'Direct download ready'
                : analysis.status === 'restricted-platform'
                  ? lang === 'ru'
                    ? 'Прямое извлечение недоступно'
                    : 'Direct extraction unavailable'
                  : lang === 'ru'
                    ? 'Не прямой медиафайл'
                    : 'Unsupported URL'}
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <p className="text-sm leading-relaxed text-[#C8D0DB]">{analysis.summary}</p>

            {/* Compact structured steps */}
            {analysis.status !== 'direct-ready' && (
              <div className="rounded-lg border border-[#1A1E26] bg-[#0B0D10] p-3.5 space-y-2">
                <p className="text-xs font-medium text-[#F2F4F7]">
                  {lang === 'ru' ? 'Официальный способ' : 'Alternative workflow'}
                </p>
                <ol className="space-y-1.5 text-xs text-[#9098A6]">
                  {analysis.nextSteps.map((step, i) => (
                    <li key={step} className="flex items-start gap-2.5">
                      <span className="font-[var(--font-mono)] text-[10.5px] text-[#4C8DFF] mt-0.5">
                        {i + 1}.
                      </span>
                      <span className="leading-relaxed">{step}</span>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {analysis.status === 'direct-ready' && (
                <Button
                  variant="primary"
                  size="md"
                  loading={downloading}
                  onClick={handleDirectDownload}
                  iconLeft={<Download className="h-4 w-4" />}
                >
                  {lang === 'ru' ? 'Скачать файл' : 'Download file'}
                </Button>
              )}

              <Button
                variant="secondary"
                size="md"
                onClick={() => fileInputRef.current?.click()}
                iconLeft={<Upload className="h-4 w-4" />}
              >
                {lang === 'ru' ? 'Импортировать свой файл' : 'Import own file'}
              </Button>
            </div>
          </div>
        </section>
      )}

      {downloading && (
        <ProgressIndicator
          progress={progress}
          indeterminate={indeterminate}
          stage={lang === 'ru' ? 'Загрузка файла...' : 'Downloading file...'}
          fileName={analysis?.url?.toString()}
          onCancel={() => abortRef.current?.abort()}
        />
      )}

      {result && (
        <ResultPanel
          title={lang === 'ru' ? 'Файл готов' : 'Ready to download'}
          fileName={result.fileName}
          outputSize={result.blob.size}
          mimeType={result.blob.type}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={() => {
            if (result.url) URL.revokeObjectURL(result.url);
            setResult(null);
            setAnalysis(null);
            setUrlInput('');
          }}
          preview={
            result.kind === 'image' ? (
              <img src={result.url} alt={result.fileName} className="max-h-[320px] rounded-lg object-contain" />
            ) : result.kind === 'video' ? (
              <video src={result.url} controls playsInline className="max-h-[320px] w-full rounded-lg bg-black object-contain" />
            ) : result.kind === 'audio' ? (
              <audio src={result.url} controls className="w-full max-w-md" />
            ) : undefined
          }
        />
      )}

      {/* Compact compatible local tools strip */}
      <section className="pt-2 space-y-3">
        <h2 className="text-xs font-medium uppercase tracking-[0.1em] text-[#5F6775]">
          {lang === 'ru'
            ? `Совместимые инструменты для ${platform.name}`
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
