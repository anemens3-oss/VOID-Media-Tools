import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Clock,
  Download,
  ExternalLink,
  Info,
  Link2,
  RefreshCw,
  Search,
  Trash2,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AdvancedSection } from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { downloaderEngine } from '@/lib/downloader/engine';
import { clearHistory, loadHistory, saveHistoryEntry } from '@/lib/downloader/history';
import type {
  AnalysisResult,
  DownloadProgress,
  HistoryEntry,
  MediaFormatOption,
} from '@/lib/downloader/types';
import { formatBytes } from '@/lib/format';
import { triggerBlobDownload } from '@/lib/files';
import { useI18n } from '@/i18n/I18nContext';
import { useSeo } from '@/lib/seo';

export function ImportMediaPage() {
  const { lang } = useI18n();
  useSeo({
    title: 'VOID Media Downloader — Universal High-Quality Importer',
    description:
      'Analyze media URLs, inspect genuine original formats, and download permitted direct video, audio, and image files without re-encoding.',
    canonicalPath: '/import',
  });

  const navigate = useNavigate();
  const [urlInput, setUrlInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [selectedFormatId, setSelectedFormatId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [downloading, setDownloading] = useState(false);
  const [dlProgress, setDlProgress] = useState<DownloadProgress | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());

  const analyzeAbortRef = useRef<AbortController | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    fileName: string;
    kind: 'video' | 'audio' | 'image' | 'unknown';
    format: MediaFormatOption;
  } | null>(null);

  useEffect(() => {
    return () => {
      analyzeAbortRef.current?.abort();
      downloadAbortRef.current?.abort();
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result?.url]);

  // Instant source detection as user types
  const liveDetection = useMemo(() => {
    if (!urlInput.trim()) return null;
    const d = downloaderEngine.detectSource(urlInput);
    return d.valid ? d : null;
  }, [urlInput]);

  const selectedFormat = useMemo(() => {
    if (!analysis || analysis.formats.length === 0) return null;
    return analysis.formats.find((f) => f.id === selectedFormatId) ?? analysis.formats[0];
  }, [analysis, selectedFormatId]);

  const currentStep = result ? 4 : downloading ? 4 : analysis ? 3 : analyzing ? 2 : 1;

  const runAnalysis = async (raw: string) => {
    const target = raw.trim();
    if (!target) {
      setError(lang === 'ru' ? 'Вставьте ссылку на медиафайл.' : 'Paste a media URL first.');
      return;
    }

    analyzeAbortRef.current?.abort();
    downloadAbortRef.current?.abort();
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);
    setError(null);
    setAnalyzing(true);
    setAnalysis(null);
    setSelectedFormatId(null);

    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    try {
      const res = await downloaderEngine.analyze(target, controller.signal);
      setAnalysis(res);
      if (res.formats.length > 0) {
        setSelectedFormatId(res.formats[0].id);
      }
      if (res.detection.valid) {
        const nextHistory = saveHistoryEntry({
          url: target,
          sourceName: res.detection.sourceName,
          subtype: res.detection.subtype,
          providerId: res.detection.providerId,
          status: res.status,
          timestamp: Date.now(),
        });
        setHistory(nextHistory);
      }
      if (res.status === 'error' && !res.detection.valid) {
        setError(res.summary);
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setError(err instanceof Error ? err.message : 'Analysis failed.');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleAnalyzeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void runAnalysis(urlInput);
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrlInput(text.trim());
        setError(null);
      }
    } catch {
      setError(
        lang === 'ru'
          ? 'Нет доступа к буферу обмена. Вставьте ссылку через Ctrl+V.'
          : 'Clipboard access blocked. Paste directly using Ctrl+V.',
      );
    }
  };

  const handleDownload = async (format: MediaFormatOption) => {
    setError(null);
    setDownloading(true);
    setDlProgress(null);
    const controller = new AbortController();
    downloadAbortRef.current = controller;

    try {
      const blob = await downloaderEngine.download(format, setDlProgress, controller.signal);
      if (result?.url) URL.revokeObjectURL(result.url);
      const kind = blob.type.startsWith('video/')
        ? 'video'
        : blob.type.startsWith('audio/')
          ? 'audio'
          : blob.type.startsWith('image/')
            ? 'image'
            : analysis?.detection.mediaKind ?? 'unknown';

      const objectUrl = URL.createObjectURL(blob);
      setResult({
        blob,
        url: objectUrl,
        fileName: format.fileName,
        kind,
        format,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError(lang === 'ru' ? 'Загрузка отменена.' : 'Download cancelled.');
      } else if (err instanceof TypeError) {
        setError(
          lang === 'ru'
            ? 'Сервер заблокировал прямое скачивание через CORS. Нажмите «Открыть прямую ссылку», чтобы сохранить оригинал в браузере.'
            : 'The remote host blocked direct browser fetch via CORS. Click "Open direct URL" to save the original file natively.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Download failed.');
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

  const steps =
    lang === 'ru'
      ? ['Вставьте URL', 'Анализ', 'Выбор качества', 'Загрузка']
      : ['Paste URL', 'Analyze', 'Select quality', 'Download'];

  return (
    <div className="mx-auto max-w-[920px] px-4 sm:px-6 py-9 sm:py-12 space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-[32px] font-semibold tracking-[-0.028em] text-[#F2F4F7]">
          {lang === 'ru' ? 'Универсальный загрузчик медиа' : 'Media Downloader'}
        </h1>
        <p className="text-sm text-[#9098A6]">
          {lang === 'ru'
            ? 'Вставьте ссылку, проверьте реальные форматы и скачайте оригинал без перекодирования.'
            : 'Paste a URL, inspect genuinely available formats, and download original quality when permitted.'}
        </p>
      </header>

      {/* 4-Step progress strip */}
      <ol className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-xs">
        {steps.map((label, idx) => {
          const num = idx + 1;
          const active = currentStep === num;
          const done = currentStep > num;
          return (
            <li
              key={label}
              className={`flex items-center gap-2 rounded-lg border px-3 py-2 transition-colors ${
                active
                  ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/[0.08] text-[#F2F4F7]'
                  : done
                    ? 'border-[#252B36] bg-[#0F1115] text-[#C8D0DB]'
                    : 'border-[#1A1E26] bg-[#0B0D10] text-[#5F6775]'
              }`}
            >
              <span
                className={`flex h-5 w-5 shrink-0 items-center justify-center rounded font-[var(--font-mono)] text-[10px] ${
                  active
                    ? 'bg-[#4C8DFF] text-white'
                    : done
                      ? 'bg-[#1F2937] text-[#6EE7B7]'
                      : 'bg-[#14171D] text-[#5F6775]'
                }`}
              >
                {num}
              </span>
              <span className="truncate font-medium">{label}</span>
            </li>
          );
        })}
      </ol>

      {/* STEP 1 — Central URL Input */}
      <form
        onSubmit={handleAnalyzeSubmit}
        className="rounded-xl border border-[#262C36] bg-[#0F1115] p-3.5 sm:p-4 space-y-3"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 flex items-center">
            <Link2 className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#5F6775]" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setError(null);
              }}
              placeholder={
                lang === 'ru'
                  ? 'Вставьте ссылку на видео, аудио или изображение...'
                  : 'Paste a video, audio, or image URL...'
              }
              aria-label="Media URL"
              className="h-12 w-full rounded-lg border border-[#262C36] bg-[#14171D] pl-10 pr-20 text-[14px] text-[#F2F4F7] placeholder-[#5F6775] focus:border-[#4C8DFF] focus:outline-none focus:ring-2 focus:ring-[#4C8DFF]/15"
            />
            <button
              type="button"
              onClick={handlePaste}
              title={lang === 'ru' ? 'Вставить из буфера' : 'Paste from clipboard'}
              className="absolute right-2 inline-flex h-8 items-center gap-1 rounded-md border border-[#262C36] bg-[#1A1F28] px-2 text-[11px] font-medium text-[#C8D0DB] hover:text-[#F2F4F7] cursor-pointer"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{lang === 'ru' ? 'Вставить' : 'Paste'}</span>
            </button>
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            loading={analyzing}
            className="h-12 px-6 shrink-0"
            iconLeft={<Search className="h-4 w-4" />}
          >
            {lang === 'ru' ? 'Проверить' : 'Analyze'}
          </Button>
        </div>

        {/* Live auto-detected source pill */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-[11.5px] text-[#5F6775]">
          {liveDetection ? (
            <span className="inline-flex items-center gap-2 text-[#C8D0DB]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4C8DFF]" />
              {lang === 'ru' ? 'Источник:' : 'Detected:'}{' '}
              <strong className="font-medium text-[#F2F4F7]">{liveDetection.sourceName}</strong>
              {liveDetection.subtype && (
                <span className="font-[var(--font-mono)] text-[10.5px] text-[#9098A6]">
                  · {liveDetection.subtype}
                </span>
              )}
            </span>
          ) : (
            <span>
              {lang === 'ru'
                ? 'YouTube, YouTube Music, Pinterest, Instagram, Facebook и прямые ссылки MP4, WebM, MOV, MP3, WAV, PNG, JPG, WebP.'
                : 'Detects YouTube, YouTube Music, Pinterest, Instagram, Facebook, and direct MP4, WebM, MOV, MP3, WAV, JPG, PNG, WebP URLs.'}
            </span>
          )}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 text-[#C8D0DB] hover:text-[#F2F4F7] cursor-pointer"
          >
            <Upload className="h-3.5 w-3.5 text-[#4C8DFF]" />
            {lang === 'ru' ? 'Свой файл' : 'Import local file'}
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

      {/* Analyzing state */}
      {analyzing && (
        <ProgressIndicator
          progress={50}
          indeterminate
          stage={lang === 'ru' ? 'Анализ источника и заголовков...' : 'Analyzing source and media headers...'}
          fileName={urlInput}
          onCancel={() => analyzeAbortRef.current?.abort()}
        />
      )}

      {/* Error banner */}
      {error && (
        <div
          role="alert"
          className="flex flex-col gap-2.5 rounded-xl border border-[#3E1D22] bg-[#180E10] px-4 py-3 text-[13px] text-[#FCA5A5]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
            <p className="leading-relaxed">{error}</p>
          </div>
          <div className="ml-6 flex flex-wrap items-center gap-3">
            {selectedFormat && (
              <Button
                variant="secondary"
                size="sm"
                onClick={() => handleDownload(selectedFormat)}
                iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
              >
                {lang === 'ru' ? 'Повторить' : 'Retry'}
              </Button>
            )}
            {analysis?.detection.url && error.toLowerCase().includes('cors') && (
              <a
                href={analysis.detection.url.toString()}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-medium text-[#4C8DFF] hover:underline"
              >
                {lang === 'ru' ? 'Открыть прямую ссылку' : 'Open direct URL'}
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            )}
          </div>
        </div>
      )}

      {/* STEP 3 — Real Analysis Result & Format Selection */}
      {analysis && !result && (
        <section className="rounded-xl border border-[#222730] bg-[#0F1115] overflow-hidden animate-void-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1E26] px-4 py-3">
            <div className="flex items-center gap-2.5 min-w-0">
              {analysis.status === 'ready' ? (
                <CheckCircle2 className="h-4 w-4 text-[#6EE7B7] shrink-0" />
              ) : (
                <Info className="h-4 w-4 text-[#4C8DFF] shrink-0" />
              )}
              <span className="truncate text-sm font-medium text-[#F2F4F7]">{analysis.title}</span>
            </div>
            <span
              className={`rounded-md border px-2 py-0.5 font-[var(--font-mono)] text-[10.5px] shrink-0 ${
                analysis.status === 'ready'
                  ? 'border-[#1E3A2A] bg-[#0E1B13] text-[#6EE7B7]'
                  : analysis.status === 'cors-blocked'
                    ? 'border-[#3B301E] bg-[#1A150D] text-[#FCD34D]'
                    : 'border-[#252B36] bg-[#14171D] text-[#C8D0DB]'
              }`}
            >
              {analysis.status === 'ready'
                ? lang === 'ru'
                  ? 'Готово к скачиванию'
                  : 'Original ready'
                : analysis.status === 'cors-blocked'
                  ? 'CORS protected'
                  : analysis.status === 'restricted'
                    ? lang === 'ru'
                      ? 'Прямое извлечение недоступно'
                      : 'Official export only'
                    : analysis.status === 'not-media'
                      ? 'Webpage (HTML)'
                      : 'Error'}
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <p className="text-sm leading-relaxed text-[#C8D0DB]">{analysis.summary}</p>

            {/* Real format/quality options (only when genuinely available) */}
            {analysis.formats.length > 0 && (
              <div className="space-y-2.5">
                <p className="text-xs font-medium text-[#F2F4F7]">
                  {lang === 'ru' ? 'Доступный формат и качество' : 'Available format & quality'}
                </p>
                <div className="space-y-2">
                  {analysis.formats.map((fmt) => {
                    const active = selectedFormat?.id === fmt.id;
                    return (
                      <button
                        key={fmt.id}
                        type="button"
                        onClick={() => setSelectedFormatId(fmt.id)}
                        className={`flex w-full flex-wrap items-center justify-between gap-3 rounded-lg border p-3.5 text-left transition-colors cursor-pointer ${
                          active
                            ? 'border-[#4C8DFF] bg-[#4C8DFF]/[0.07]'
                            : 'border-[#222730] bg-[#14171D] hover:border-[#323946]'
                        }`}
                      >
                        <div className="space-y-0.5">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="font-[var(--font-mono)] text-xs font-semibold text-[#F2F4F7]">
                              {fmt.label}
                            </span>
                            {fmt.isOriginal && (
                              <span className="rounded border border-[#1E3A2A] bg-[#0E1B13] px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] text-[#6EE7B7]">
                                {fmt.qualityLabel}
                              </span>
                            )}
                          </div>
                          <p className="text-[11.5px] text-[#9098A6]">
                            {fmt.mimeType}
                            {fmt.resolution ? ` · ${fmt.resolution}` : ''}
                            {fmt.fps ? ` · ${fmt.fps} FPS` : ''}
                          </p>
                        </div>
                        <span className="font-[var(--font-mono)] text-xs text-[#C8D0DB]">
                          {fmt.estimatedSizeBytes ? formatBytes(fmt.estimatedSizeBytes) : 'Size unknown'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Next steps for restricted / error / cors */}
            {analysis.status !== 'ready' && analysis.nextSteps.length > 0 && (
              <div className="rounded-lg border border-[#1A1E26] bg-[#0B0D10] p-3.5 space-y-2">
                <p className="text-xs font-medium text-[#F2F4F7]">
                  {lang === 'ru' ? 'Что можно сделать' : 'Recommended workflow'}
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

            {/* Action buttons */}
            <div className="flex flex-wrap items-center gap-2.5 pt-1">
              {analysis.status === 'ready' && selectedFormat && (
                <Button
                  variant="primary"
                  size="lg"
                  loading={downloading}
                  onClick={() => handleDownload(selectedFormat)}
                  iconLeft={<Download className="h-4 w-4" />}
                >
                  {lang === 'ru' ? 'Скачать оригинал' : 'Download original'}
                </Button>
              )}

              {analysis.status === 'cors-blocked' && selectedFormat && (
                <>
                  <a
                    href={selectedFormat.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex h-10 items-center gap-2 rounded-lg bg-[#F2F4F7] px-4 text-sm font-medium text-[#090A0C] hover:bg-white transition-colors"
                  >
                    <ExternalLink className="h-4 w-4" />
                    {lang === 'ru' ? 'Открыть прямую ссылку' : 'Open direct URL'}
                  </a>
                  <Button
                    variant="secondary"
                    size="lg"
                    loading={downloading}
                    onClick={() => handleDownload(selectedFormat)}
                  >
                    {lang === 'ru' ? 'Попробовать fetch' : 'Try fetch anyway'}
                  </Button>
                </>
              )}

              <Button
                variant="secondary"
                size="md"
                onClick={() => fileInputRef.current?.click()}
                iconLeft={<Upload className="h-4 w-4" />}
              >
                {lang === 'ru' ? 'Импортировать свой файл' : 'Import own file'}
              </Button>

              {analysis.platformRoute && (
                <Link
                  to={analysis.platformRoute}
                  className="inline-flex items-center gap-1.5 px-2 text-xs font-medium text-[#4C8DFF] hover:text-[#6BA2FF]"
                >
                  {lang === 'ru' ? 'Страница платформы' : `${analysis.detection.sourceName} page`}
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              )}
            </div>

            {/* Collapsible technical probe details */}
            {analysis.probe && (
              <AdvancedSection title={lang === 'ru' ? 'Технические детали' : 'Technical details'}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-[11px] font-[var(--font-mono)] text-[#9098A6]">
                  <div>
                    <span className="text-[#5F6775]">HTTP Status: </span>
                    <span className="text-[#C8D0DB]">{analysis.probe.httpStatus ?? 'CORS blocked'}</span>
                  </div>
                  <div>
                    <span className="text-[#5F6775]">Accept-Ranges: </span>
                    <span className="text-[#C8D0DB]">{analysis.probe.acceptRanges ? 'bytes' : 'no'}</span>
                  </div>
                  <div className="sm:col-span-2 truncate">
                    <span className="text-[#5F6775]">Content-Type: </span>
                    <span className="text-[#C8D0DB]">{analysis.probe.contentType ?? '—'}</span>
                  </div>
                  <div className="sm:col-span-2 truncate">
                    <span className="text-[#5F6775]">Resolved URL: </span>
                    <span className="text-[#C8D0DB]">{analysis.probe.finalUrl ?? analysis.detection.url?.toString()}</span>
                  </div>
                </div>
              </AdvancedSection>
            )}
          </div>
        </section>
      )}

      {/* STEP 4 — Streaming Download Progress */}
      {downloading && (
        <ProgressIndicator
          progress={dlProgress && !dlProgress.indeterminate ? dlProgress.percent : 50}
          indeterminate={!dlProgress || dlProgress.indeterminate}
          stage={lang === 'ru' ? 'Скачивание оригинала...' : 'Downloading original file...'}
          detail={
            dlProgress && !dlProgress.indeterminate
              ? `${formatBytes(dlProgress.loadedBytes)} / ${formatBytes(dlProgress.totalBytes)} · ${formatBytes(dlProgress.speedBps)}/s · ${formatBytes(dlProgress.remainingBytes)} remaining`
              : undefined
          }
          fileName={selectedFormat?.fileName}
          onCancel={() => downloadAbortRef.current?.abort()}
        />
      )}

      {/* Downloaded Result */}
      {result && (
        <ResultPanel
          title={lang === 'ru' ? 'Оригинал готов к сохранению' : 'Original file ready'}
          fileName={result.fileName}
          outputSize={result.blob.size}
          mimeType={result.blob.type}
          extraMeta={[
            { label: 'Quality', value: 'Original (no re-encode)' },
            { label: 'Container', value: result.format.container },
          ]}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={() => {
            if (result.url) URL.revokeObjectURL(result.url);
            setResult(null);
            setAnalysis(null);
            setUrlInput('');
          }}
          preview={
            result.kind === 'image' ? (
              <img src={result.url} alt={result.fileName} className="max-h-[340px] rounded-lg object-contain" />
            ) : result.kind === 'video' ? (
              <video src={result.url} controls playsInline className="max-h-[340px] w-full rounded-lg bg-black object-contain" />
            ) : result.kind === 'audio' ? (
              <audio src={result.url} controls className="w-full max-w-md" />
            ) : undefined
          }
        />
      )}

      {/* Recent Analysis History */}
      {history.length > 0 && (
        <section className="border-t border-[#1D2129] pt-6 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="inline-flex items-center gap-2 text-xs font-medium uppercase tracking-[0.1em] text-[#5F6775]">
              <Clock className="h-3.5 w-3.5" />
              {lang === 'ru' ? 'Недавние проверки' : 'Recent analysis history'}
            </h2>
            <button
              type="button"
              onClick={() => {
                clearHistory();
                setHistory([]);
              }}
              className="inline-flex items-center gap-1 text-xs text-[#9098A6] hover:text-[#F2F4F7] cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              {lang === 'ru' ? 'Очистить' : 'Clear'}
            </button>
          </div>
          <div className="divide-y divide-[#1A1E26] rounded-xl border border-[#222730] bg-[#0F1115] overflow-hidden">
            {history.slice(0, 6).map((item) => (
              <button
                key={`${item.url}-${item.timestamp}`}
                type="button"
                onClick={() => {
                  setUrlInput(item.url);
                  void runAnalysis(item.url);
                }}
                className="flex w-full items-center justify-between gap-3 px-4 py-2.5 text-left transition-colors hover:bg-[#14171D] cursor-pointer"
              >
                <div className="min-w-0">
                  <p className="truncate font-[var(--font-mono)] text-xs text-[#C8D0DB]">
                    {item.url}
                  </p>
                  <p className="text-[11px] text-[#5F6775]">
                    {item.sourceName} · {item.subtype}
                  </p>
                </div>
                <span className="font-[var(--font-mono)] text-[10px] uppercase text-[#5F6775] shrink-0">
                  {item.status}
                </span>
              </button>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
