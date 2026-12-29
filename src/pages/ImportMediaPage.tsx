import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  ClipboardPaste,
  Download,
  ExternalLink,
  Link2,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { AdvancedSection } from '@/components/ui/SettingsPanel';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { downloaderEngine } from '@/lib/downloader/engine';
import {
  backendAnalyze,
  backendCancelJob,
  backendGetJob,
  backendJobFileUrl,
  backendStartDownload,
  isBackendConfigured,
  isTurnstileConfigured,
  type BackendJob,
} from '@/lib/downloader/backendClient';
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
import { YandexAdBlock } from '@/components/ads/YandexAdBlock';
import { triggerPostDownloadAd } from '@/components/ads/PostDownloadAdOverlay';
import { YANDEX_ADS_ANALYSIS_BLOCK_ID } from '@/config/ads';
import { TurnstileWidget } from '@/components/security/TurnstileWidget';

export function ImportMediaPage({
  embedded = false,
  isMainHeading = false,
  customTitle,
  customSubtitle,
  customPlaceholder,
}: {
  embedded?: boolean;
  isMainHeading?: boolean;
  customTitle?: string;
  customSubtitle?: string;
  customPlaceholder?: string;
} = {}) {
  const { lang } = useI18n();
  useSeo({
    title: customTitle ?? 'VOID Media Downloader',
    description: customSubtitle ?? 'Download media in the best available quality from compatible video, audio, and image sources.',
    canonicalPath: embedded ? undefined : '/import',
  });

  const navigate = useNavigate();
  const [urlInput, setUrlInput] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [analyzeStatus, setAnalyzeStatus] = useState('');
  const [analysis, setAnalysis] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const [downloadingId, setDownloadingId] = useState<string | null>(null);
  const [dlProgress, setDlProgress] = useState<DownloadProgress | null>(null);
  const [backendJob, setBackendJob] = useState<BackendJob | null>(null);
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [turnstileToken, setTurnstileToken] = useState<string | null>(null);
  const [turnstileResetKey, setTurnstileResetKey] = useState(0);

  const analyzeAbortRef = useRef<AbortController | null>(null);
  const downloadAbortRef = useRef<AbortController | null>(null);
  const jobPollRef = useRef<number | null>(null);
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
      if (jobPollRef.current) {
        window.clearInterval(jobPollRef.current);
        jobPollRef.current = null;
      }
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [result?.url]);

  const activeFormat = useMemo(() => {
    if (!analysis || !downloadingId) return null;
    return analysis.formats.find((f) => f.id === downloadingId) ?? null;
  }, [analysis, downloadingId]);

  const runAnalysis = async (raw: string) => {
    const target = raw.trim();
    if (!target) {
      setError(
        lang === 'ru'
          ? 'Вставьте ссылку на видео, аудио или изображение.'
          : 'Please paste a video, audio, or image URL.',
      );
      return;
    }

    analyzeAbortRef.current?.abort();
    downloadAbortRef.current?.abort();
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);
    setError(null);
    setAnalysis(null);
    setAnalyzing(true);
    setAnalyzeStatus(lang === 'ru' ? 'Определение источника...' : 'Detecting source...');

    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    try {
      const detection = downloaderEngine.detectSource(target);
      if (!detection.valid) {
        setError(detection.error ?? (lang === 'ru' ? 'Некорректная ссылка.' : 'Invalid URL.'));
        setAnalyzing(false);
        return;
      }

      setAnalyzeStatus(
        lang === 'ru' ? 'Анализ медиа и доступных форматов...' : 'Analyzing media and available formats...',
      );

      // If optional FastAPI + yt-dlp backend is configured, use it for real platform metadata & formats
      if (isBackendConfigured() && detection.providerId !== 'direct') {
        if (isTurnstileConfigured() && !turnstileToken) {
          setError(
            lang === 'ru'
              ? 'Подтвердите проверку безопасности (Turnstile) перед анализом ссылки.'
              : 'Please complete the security check (Turnstile) before analyzing.',
          );
          setAnalyzing(false);
          return;
        }
        const tokenToUse = turnstileToken;
        if (tokenToUse) setTurnstileToken(null);
        const bRes = await backendAnalyze(target, controller.signal, tokenToUse).finally(() => {
          if (isTurnstileConfigured()) setTurnstileResetKey((k) => k + 1);
        });
        const mappedFormats: MediaFormatOption[] = bRes.formats.map((f) => ({
          id: `backend:${f.id}`,
          label: `${f.qualityLabel} ${f.container}`,
          qualityLabel: f.qualityLabel,
          container: f.container,
          mimeType: f.mimeType,
          resolution: f.resolution ?? undefined,
          fps: f.fps ?? undefined,
          videoCodec: f.videoCodec ?? undefined,
          audioCodec: f.audioCodec ?? undefined,
          estimatedSizeBytes: f.estimatedSizeBytes ?? undefined,
          hasAudio: f.hasAudio,
          hasVideo: f.hasVideo,
          requiresMuxing: f.requiresMuxing,
          isOriginal: f.isOriginal,
          upscaleMode: f.upscaleMode,
          estimatedSeconds: f.estimatedSeconds ?? undefined,
          url: target,
          fileName: `${bRes.title}.${f.container.toLowerCase()}`,
        }));
        const res: AnalysisResult = {
          detection,
          capabilities: {
            directDownload: mappedFormats.length > 0,
            supportsQualitySelection: mappedFormats.length > 1,
            supportsOriginalPreservation: true,
            requiresOfficialExport: false,
            neverCollectsCookies: true,
            note: `Analyzed via backend (${bRes.extractor}).`,
          },
          status: mappedFormats.length > 0 ? 'ready' : 'error',
          title: bRes.title,
          summary: mappedFormats.length > 0
            ? `${bRes.uploader ? `${bRes.uploader} · ` : ''}${mappedFormats.length} formats returned by backend.`
            : 'No downloadable formats returned.',
          formats: mappedFormats,
          nextSteps: [],
          previewUrl: bRes.thumbnail ?? undefined,
          durationSec: bRes.duration ?? undefined,
          analyzedAt: Date.now(),
        };
        setAnalysis(res);
        setHistory(
          saveHistoryEntry({
            url: target,
            sourceName: bRes.extractor || detection.sourceName,
            subtype: detection.subtype,
            providerId: detection.providerId,
            status: res.status,
            timestamp: Date.now(),
          }),
        );
        return;
      }

      const res = await downloaderEngine.analyze(target, controller.signal);

      setAnalyzeStatus(lang === 'ru' ? 'Подготовка вариантов загрузки...' : 'Preparing download options...');
      setAnalysis(res);

      const nextHistory = saveHistoryEntry({
        url: target,
        sourceName: res.detection.sourceName,
        subtype: res.detection.subtype,
        providerId: res.detection.providerId,
        status: res.status,
        timestamp: Date.now(),
      });
      setHistory(nextHistory);
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        setError(err instanceof Error ? err.message : 'Unable to analyze this URL.');
      }
    } finally {
      setAnalyzing(false);
      setAnalyzeStatus('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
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
          ? 'Вставьте ссылку с помощью Ctrl+V.'
          : 'Paste directly using Ctrl+V.',
      );
    }
  };

  const handleDownloadFormat = async (format: MediaFormatOption) => {
    setError(null);
    setDownloadingId(format.id);
    setDlProgress(null);
    setBackendJob(null);

    // Backend yt-dlp job workflow (when format came from POST /api/analyze)
    if (format.id.startsWith('backend:')) {
      if (isTurnstileConfigured() && !turnstileToken) {
        setError(
          lang === 'ru'
            ? 'Подтвердите проверку безопасности (Turnstile) перед скачиванием.'
            : 'Please complete the security check (Turnstile) before downloading.',
        );
        setDownloadingId(null);
        return;
      }
      const tokenToUse = turnstileToken;
      if (tokenToUse) setTurnstileToken(null);
      const rawFormatId = format.id.replace(/^backend:/, '');
      const isMp3Option = rawFormatId.startsWith('mp3-');
      const isPinAiVideoOption = rawFormatId.startsWith('pin-vid-ai:');
      const isPinImageOption =
        rawFormatId.startsWith('pin-image:') ||
        rawFormatId.startsWith('pin-resize:') ||
        rawFormatId.startsWith('pin-ai:');
      const isPinAnyAiOption = isPinImageOption || isPinAiVideoOption;
      const parsedBitrate = isMp3Option ? Number(rawFormatId.split('-')[1]) : NaN;
      const validBitrate =
        parsedBitrate === 128 || parsedBitrate === 192 || parsedBitrate === 256 || parsedBitrate === 320
          ? (parsedBitrate as 128 | 192 | 256 | 320)
          : undefined;
      try {
        const job = await backendStartDownload({
          url: format.url,
          formatId: rawFormatId,
          audioFormat: isPinImageOption
            ? undefined
            : isMp3Option
              ? 'mp3'
              : !format.hasVideo && ['mp3', 'm4a', 'opus', 'wav', 'flac'].includes(format.container.toLowerCase())
                ? (format.container.toLowerCase() as 'mp3' | 'm4a' | 'opus' | 'wav' | 'flac')
                : undefined,
          audioBitrate: validBitrate,
          title: analysis?.title || 'void-media',
          turnstileToken: tokenToUse,
        }).finally(() => {
          if (isTurnstileConfigured()) setTurnstileResetKey((k) => k + 1);
        });
        setBackendJob(job);

        const poll = async () => {
          try {
            const latest = await backendGetJob(job.id);
            setBackendJob(latest);
            setDlProgress({
              loadedBytes: 0,
              totalBytes: 0,
              percent: latest.progress,
              speedBps: 0,
              remainingBytes: 0,
              indeterminate:
                latest.status === 'queued' || (latest.status === 'merging' && !isPinAnyAiOption),
            });

            if (latest.status === 'completed') {
              if (jobPollRef.current) window.clearInterval(jobPollRef.current);
              jobPollRef.current = null;
              setDownloadingId(null);
              const fileUrl = backendJobFileUrl(latest.id);
              const a = document.createElement('a');
              a.href = fileUrl;
              a.download = latest.fileName || format.fileName;
              document.body.appendChild(a);
              a.click();
              document.body.removeChild(a);
              // Полноэкранная реклама строго ПОСЛЕ успешного завершения скачивания
              window.setTimeout(() => triggerPostDownloadAd(), 600);
            } else if (latest.status === 'error' || latest.status === 'cancelled') {
              if (jobPollRef.current) window.clearInterval(jobPollRef.current);
              jobPollRef.current = null;
              setDownloadingId(null);
              setError(latest.error || (latest.status === 'cancelled' ? 'Download cancelled.' : 'Download failed.'));
            }
          } catch (err) {
            if (jobPollRef.current) window.clearInterval(jobPollRef.current);
            jobPollRef.current = null;
            setDownloadingId(null);
            setError(err instanceof Error ? err.message : 'Lost connection to backend job.');
          }
        };

        jobPollRef.current = window.setInterval(() => void poll(), 1000);
        void poll();
      } catch (err) {
        setDownloadingId(null);
        setError(err instanceof Error ? err.message : 'Failed to start backend download.');
      }
      return;
    }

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

      const url = URL.createObjectURL(blob);
      setResult({
        blob,
        url,
        fileName: format.fileName,
        kind,
        format,
      });
      window.setTimeout(() => triggerPostDownloadAd(), 600);
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError(lang === 'ru' ? 'Загрузка отменена.' : 'Download cancelled.');
      } else if (err instanceof TypeError) {
        setError(
          lang === 'ru'
            ? 'Сайт ограничил прямое скачивание в браузере (CORS). Откройте ссылку напрямую, чтобы сохранить файл.'
            : 'The host blocked direct in-browser download (CORS). Open the direct link to save it natively.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Download failed.');
      }
    } finally {
      setDownloadingId(null);
    }
  };

  const handleLocalPick = (file: File) => {
    if (file.type.startsWith('audio/')) navigate('/audio/converter');
    else if (file.type.startsWith('image/')) navigate('/images/converter');
    else navigate('/video/converter');
  };

  return (
    <div className={embedded ? 'w-full pt-6 pb-10' : 'mx-auto max-w-[740px] px-4 sm:px-6 pt-14 pb-20 sm:pt-24 sm:pb-28'}>
      {/* Minimal Centered Hero */}
      <header className="text-center space-y-2.5">
        {embedded && !isMainHeading ? (
          <h2 className="text-[24px] sm:text-[32px] font-semibold tracking-[-0.03em] text-[#F4F6F8]">
            {customTitle ?? (lang === 'ru' ? 'VOID ЗАГРУЗЧИК МЕДИА' : 'VOID MEDIA DOWNLOADER')}
          </h2>
        ) : (
          <h1 className="text-[26px] sm:text-[36px] font-semibold tracking-[-0.03em] text-[#F4F6F8]">
            {customTitle ?? (lang === 'ru' ? 'VOID ЗАГРУЗЧИК МЕДИА' : 'VOID MEDIA DOWNLOADER')}
          </h1>
        )}
        <p className="text-sm sm:text-[15px] text-[#969DA8]">
          {customSubtitle ?? (lang === 'ru'
            ? 'Скачивайте медиа в лучшем доступном качестве.'
            : 'Download media in the best available quality.')}
        </p>
      </header>

      {/* Primary URL Input + Action */}
      <form onSubmit={handleSubmit} className="mt-8 space-y-3">
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 flex items-center">
            <Link2 className="pointer-events-none absolute left-4 h-4 w-4 text-[#626B78]" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setError(null);
              }}
              placeholder={
                customPlaceholder ??
                (lang === 'ru'
                  ? 'Вставьте ссылку на видео или медиа...'
                  : 'Paste video or media URL here...')
              }
              aria-label={lang === 'ru' ? 'Вставьте ссылку на видео или медиа' : 'Paste video or media URL'}
              className="h-13 w-full rounded-xl border border-[#252B34] bg-[#101216] pl-11 pr-20 text-[14.5px] text-[#F4F6F8] placeholder-[#626B78] transition-colors focus:border-[#4C8DFF] focus:outline-none focus:ring-2 focus:ring-[#4C8DFF]/15"
            />
            <button
              type="button"
              onClick={handlePaste}
              title={lang === 'ru' ? 'Вставить' : 'Paste'}
              className="absolute right-2.5 inline-flex h-8 items-center gap-1 rounded-lg border border-[#252B34] bg-[#151920] px-2.5 text-xs font-medium text-[#C8D0DB] hover:text-[#F4F6F8] transition-colors cursor-pointer"
            >
              <ClipboardPaste className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">{lang === 'ru' ? 'Вставить' : 'Paste'}</span>
            </button>
          </div>

          <Button
            type="submit"
            variant="accent"
            size="lg"
            loading={analyzing}
            className="h-13 px-7 text-[14.5px] font-medium rounded-xl shrink-0"
          >
            {lang === 'ru' ? 'Анализировать' : 'Analyze'}
          </Button>
        </div>

        <p className="text-center text-xs text-[#626B78]">
          {lang === 'ru'
            ? 'Поддерживаются ссылки YouTube, YouTube Music, Pinterest и прямые медиафайлы.'
            : 'Supports YouTube, YouTube Music, Pinterest, and direct media URLs.'}
        </p>

        <TurnstileWidget resetKey={turnstileResetKey} onToken={setTurnstileToken} />
      </form>

      {/* Honest Analysis Loading State */}
      {analyzing && (
        <div className="mt-8 flex items-center justify-center gap-2.5 rounded-xl border border-[#252B34] bg-[#101216] px-4 py-4 text-sm text-[#C8D0DB]">
          <Loader2 className="h-4 w-4 animate-spin text-[#4C8DFF]" />
          <span>{analyzeStatus}</span>
        </div>
      )}

      {/* Clean Error Banner */}
      {error && (
        <div
          role="alert"
          className="mt-6 flex flex-col gap-2 rounded-xl border border-[#3E1D22] bg-[#180E10] px-4 py-3 text-sm text-[#FCA5A5]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
            <p className="leading-relaxed">{error}</p>
          </div>
          {analysis?.detection.url && error.toLowerCase().includes('cors') && (
            <a
              href={analysis.detection.url.toString()}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#4C8DFF] hover:underline"
            >
              {lang === 'ru' ? 'Открыть ссылку в браузере' : 'Open direct link in browser'}
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Active Download Progress Bar */}
      {downloadingId && activeFormat && (
        <div className="mt-6 rounded-xl border border-[#252B34] bg-[#101216] p-4 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-sm font-medium text-[#F4F6F8] truncate">
                {backendJob ? backendJob.stage : lang === 'ru' ? 'Загрузка' : 'Downloading'} — {activeFormat.fileName}
              </p>
              {backendJob ? (
                <p className="mt-0.5 font-[var(--font-mono)] text-xs text-[#969DA8]">
                  {backendJob.speed ? `${backendJob.speed}` : backendJob.stage}
                  {backendJob.eta ? ` · ETA ${backendJob.eta}` : ''}
                </p>
              ) : dlProgress && !dlProgress.indeterminate ? (
                <p className="mt-0.5 font-[var(--font-mono)] text-xs text-[#969DA8]">
                  {formatBytes(dlProgress.loadedBytes)} / {formatBytes(dlProgress.totalBytes)}
                  {' · '}
                  {formatBytes(dlProgress.speedBps)}/s
                </p>
              ) : null}
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {dlProgress && !dlProgress.indeterminate && (
                <span className="font-[var(--font-mono)] text-sm text-[#F4F6F8]">
                  {dlProgress.percent}%
                </span>
              )}
              <button
                type="button"
                onClick={() => {
                  if (jobPollRef.current) {
                    window.clearInterval(jobPollRef.current);
                    jobPollRef.current = null;
                  }
                  if (backendJob) {
                    void backendCancelJob(backendJob.id);
                    setBackendJob(null);
                    setDownloadingId(null);
                  } else {
                    downloadAbortRef.current?.abort();
                  }
                }}
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#252B34] bg-[#151920] text-[#969DA8] hover:text-[#F4F6F8] cursor-pointer"
                aria-label="Cancel download"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#1C212A]">
            <div
              className={`h-full rounded-full bg-[#4C8DFF] transition-all duration-150 ${
                !dlProgress || dlProgress.indeterminate ? 'w-1/3 animate-void-shimmer' : ''
              }`}
              style={
                dlProgress && !dlProgress.indeterminate
                  ? { width: `${dlProgress.percent}%` }
                  : undefined
              }
            />
          </div>
        </div>
      )}

      {/* Completed File Result */}
      {result && (
        <div className="mt-8">
          <ResultPanel
            title={lang === 'ru' ? 'Готово к сохранению' : 'Ready to save'}
            fileName={result.fileName}
            outputSize={result.blob.size}
            mimeType={result.blob.type}
            extraMeta={[{ label: lang === 'ru' ? 'Качество' : 'Quality', value: 'Original' }]}
            onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
            onReset={() => {
              if (result.url) URL.revokeObjectURL(result.url);
              setResult(null);
              setAnalysis(null);
              setUrlInput('');
            }}
            preview={
              result.kind === 'image' ? (
                <img src={result.url} alt={result.fileName} className="max-h-[300px] rounded-lg object-contain" />
              ) : result.kind === 'video' ? (
                <video src={result.url} controls playsInline className="max-h-[300px] w-full rounded-lg bg-black object-contain" />
              ) : result.kind === 'audio' ? (
                <audio src={result.url} controls className="w-full max-w-md" />
              ) : undefined
            }
          />
        </div>
      )}

      {/* Analysis Result Card — Clean Quality Table OR Honest Restriction */}
      {analysis && !result && (
        <section className="mt-8 rounded-xl border border-[#252B34] bg-[#101216] overflow-hidden animate-void-fade-up">
          {/* Header summary */}
          <div className="flex items-start gap-4 border-b border-[#1E242E] p-4 sm:p-5">
            {analysis.previewUrl &&
              (analysis.detection.mediaKind === 'image' ||
                analysis.formats.some((f) => f.upscaleMode || f.id.startsWith('backend:pin-image:') || f.id.startsWith('backend:mp3-'))) && (
              <img
                src={analysis.previewUrl}
                alt={analysis.title}
                className="h-16 w-16 shrink-0 rounded-lg border border-[#252B34] bg-[#08090B] object-cover"
              />
            )}
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-[var(--font-mono)] text-[10.5px] uppercase tracking-wider text-[#4C8DFF]">
                  {analysis.status === 'ready'
                    ? lang === 'ru'
                      ? 'МЕДИА НАЙДЕНО'
                      : 'MEDIA FOUND'
                    : analysis.detection.sourceName}
                </span>
                {analysis.status === 'ready' && (
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                )}
              </div>
              <h2 className="mt-1 truncate text-base font-semibold text-[#F4F6F8]">
                {analysis.title}
              </h2>
              {analysis.status === 'ready' && (
                <p className="mt-0.5 text-xs text-[#969DA8]">
                  {analysis.detection.sourceName}
                  {analysis.detection.subtype ? ` · ${analysis.detection.subtype}` : ''}
                </p>
              )}
            </div>
          </div>

          {/* AVAILABLE DOWNLOAD OPTIONS TABLE (only genuine options) */}
          {analysis.status === 'ready' && analysis.formats.length > 0 && (() => {
            const hasUpscaleModes = analysis.formats.some((f) => Boolean(f.upscaleMode));
            const isVideoUpscaleTable = hasUpscaleModes && analysis.formats.some((f) => f.hasVideo);
            const hasAiOptions = analysis.formats.some((f) => f.upscaleMode === 'ai-upscale');
            const showEtaCol = isVideoUpscaleTable && analysis.formats.some((f) => typeof f.estimatedSeconds === 'number');
            return (
            <div className="p-4 sm:p-5 space-y-3">
              <p className="font-[var(--font-mono)] text-[10.5px] uppercase tracking-wider text-[#626B78]">
                {hasUpscaleModes
                  ? isVideoUpscaleTable
                    ? lang === 'ru'
                      ? 'Качество видео'
                      : 'Video quality'
                    : lang === 'ru'
                      ? 'Качество изображения'
                      : 'Image quality'
                  : lang === 'ru'
                    ? 'Доступные варианты загрузки'
                    : 'Available download options'}
              </p>
              <div className="overflow-x-auto rounded-lg border border-[#1E242E]">
                <table className="w-full text-left text-sm">
                  <thead className="border-b border-[#1E242E] bg-[#0B0D10] text-[11px] uppercase tracking-wider text-[#626B78]">
                    <tr>
                      <th className="px-3.5 py-2.5 font-medium">{lang === 'ru' ? 'Качество' : 'Quality'}</th>
                      {hasUpscaleModes && (
                        <th className="px-3.5 py-2.5 font-medium">{lang === 'ru' ? 'Статус' : 'Status'}</th>
                      )}
                      {isVideoUpscaleTable && (
                        <th className="px-3.5 py-2.5 font-medium">FPS</th>
                      )}
                      <th className="px-3.5 py-2.5 font-medium">{lang === 'ru' ? 'Формат' : 'Format'}</th>
                      {showEtaCol && (
                        <th className="px-3.5 py-2.5 font-medium">{lang === 'ru' ? 'Время' : 'ETA'}</th>
                      )}
                      <th className="px-3.5 py-2.5 font-medium">{lang === 'ru' ? 'Размер' : 'Size'}</th>
                      <th className="px-3.5 py-2.5 text-right font-medium" />
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#1A1E26]">
                    {analysis.formats.map((fmt) => {
                      const statusBadge =
                        fmt.upscaleMode === 'original'
                          ? { label: lang === 'ru' ? 'Оригинал' : 'Original', cls: 'text-[#6EE7B7] border-[#1F3A31] bg-[#0E1E19]' }
                          : fmt.upscaleMode === 'available'
                            ? { label: lang === 'ru' ? 'Доступно' : 'Available', cls: 'text-[#C8D0DB] border-[#252B34] bg-[#151920]' }
                            : fmt.upscaleMode === 'ai-upscale'
                              ? { label: lang === 'ru' ? 'AI-улучшение' : 'AI upscale', cls: 'text-[#7AB0FF] border-[#1F3558] bg-[#0F1B2E]' }
                              : fmt.upscaleMode === 'ai-unavailable'
                                ? { label: lang === 'ru' ? 'AI недоступен' : 'AI unavailable', cls: 'text-[#FCA5A5] border-[#3E1D22] bg-[#180E10]' }
                                : null;
                      return (
                      <tr key={`${fmt.id}:${fmt.qualityLabel}`} className="hover:bg-[#14171D]/70 transition-colors">
                        <td className="px-3.5 py-3">
                          <span className="font-medium text-[#F4F6F8]">{fmt.qualityLabel}</span>
                          {fmt.resolution && (
                            <span className="ml-2 font-[var(--font-mono)] text-xs text-[#969DA8]">
                              {fmt.resolution}
                            </span>
                          )}
                        </td>
                        {hasUpscaleModes && (
                          <td className="px-3.5 py-3">
                            {statusBadge && (
                              <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[11px] font-medium ${statusBadge.cls}`}>
                                {statusBadge.label}
                              </span>
                            )}
                          </td>
                        )}
                        {isVideoUpscaleTable && (
                          <td className="px-3.5 py-3 font-[var(--font-mono)] text-xs text-[#969DA8]">
                            {fmt.fps ? `${fmt.fps}` : '—'}
                          </td>
                        )}
                        <td className="px-3.5 py-3 font-[var(--font-mono)] text-xs text-[#C8D0DB]">
                          {fmt.container}
                        </td>
                        {showEtaCol && (
                          <td className="px-3.5 py-3 font-[var(--font-mono)] text-xs text-[#969DA8]">
                            {typeof fmt.estimatedSeconds === 'number'
                              ? fmt.estimatedSeconds >= 60
                                ? `~${Math.round(fmt.estimatedSeconds / 60)} мин`
                                : `~${fmt.estimatedSeconds} с`
                              : '—'}
                          </td>
                        )}
                        <td className="px-3.5 py-3 font-[var(--font-mono)] text-xs text-[#969DA8]">
                          {fmt.estimatedSizeBytes ? formatBytes(fmt.estimatedSizeBytes) : '—'}
                        </td>
                        <td className="px-3.5 py-3 text-right">
                          <Button
                            variant="primary"
                            size="sm"
                            disabled={fmt.upscaleMode === 'ai-unavailable'}
                            loading={downloadingId === fmt.id}
                            onClick={() => handleDownloadFormat(fmt)}
                            iconLeft={<Download className="h-3.5 w-3.5" />}
                          >
                            {lang === 'ru' ? 'Скачать' : 'Download'}
                          </Button>
                        </td>
                      </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
              {hasAiOptions && (
                <p className="text-[11.5px] leading-relaxed text-[#626B78]">
                  {isVideoUpscaleTable
                    ? lang === 'ru'
                      ? 'AI-улучшение видео выполняется покадрово моделью Real-ESRGAN (realesr-animevideov3) с сохранением FPS, ориентации и аудиодорожки. В отличие от BasicVSR++ / RealBasicVSR, покадровая обработка может давать лёгкое мерцание на мелких текстурах.'
                      : 'AI video upscaling runs Real-ESRGAN (realesr-animevideov3) frame-by-frame while preserving FPS, orientation, and audio. Unlike temporal networks such as BasicVSR++, minor shimmer on fine textures may occur.'
                    : lang === 'ru'
                      ? 'AI-улучшение выполняется моделью Real-ESRGAN (сохраняет пропорции без обрезки). Оно повышает чёткость, но не гарантирует восстановление деталей оригинальной 4K-съёмки.'
                      : 'AI upscaling uses Real-ESRGAN (preserves aspect ratio without cropping). It enhances sharpness but cannot guarantee true native 4K camera detail.'}
                </p>
              )}
            </div>
            );
          })()}

          {/* RESTRICTED / CORS / ERROR — concise, honest, actionable */}
          {analysis.status !== 'ready' && (
            <div className="p-4 sm:p-5 space-y-4">
              <p className="text-sm leading-relaxed text-[#C8D0DB]">{analysis.summary}</p>
              <div className="flex flex-wrap items-center gap-2.5">
                {analysis.status === 'cors-blocked' && analysis.formats[0] && (
                  <>
                    <a
                      href={analysis.formats[0].url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#F4F6F8] px-4 text-xs font-medium text-[#08090B] hover:bg-white transition-colors"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      {lang === 'ru' ? 'Открыть оригинал' : 'Open original file'}
                    </a>
                    <Button
                      variant="secondary"
                      size="sm"
                      loading={downloadingId === analysis.formats[0].id}
                      onClick={() => handleDownloadFormat(analysis.formats[0])}
                      iconLeft={<RefreshCw className="h-3.5 w-3.5" />}
                    >
                      {lang === 'ru' ? 'Попробовать снова' : 'Retry'}
                    </Button>
                  </>
                )}

                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => fileInputRef.current?.click()}
                  iconLeft={<Upload className="h-3.5 w-3.5" />}
                >
                  {lang === 'ru' ? 'Выбрать свой файл' : 'Import own file'}
                </Button>

                {analysis.platformRoute && (
                  <Link
                    to={analysis.platformRoute}
                    className="inline-flex items-center gap-1 px-2 text-xs font-medium text-[#4C8DFF] hover:text-[#6BA2FF]"
                  >
                    {lang === 'ru' ? 'Инструкция по экспорту' : 'Official export steps'}
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                )}
              </div>
            </div>
          )}

          {/* Technical probe details tucked cleanly away */}
          {analysis.probe && (
            <div className="px-4 sm:px-5 pb-4">
              <AdvancedSection title={lang === 'ru' ? 'Расширенные сведения' : 'Advanced details'}>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-[var(--font-mono)] text-[#969DA8]">
                  <div>
                    <span className="text-[#626B78]">HTTP: </span>
                    <span className="text-[#C8D0DB]">{analysis.probe.httpStatus ?? 'CORS blocked'}</span>
                  </div>
                  <div>
                    <span className="text-[#626B78]">Ranges: </span>
                    <span className="text-[#C8D0DB]">{analysis.probe.acceptRanges ? 'bytes' : 'no'}</span>
                  </div>
                  <div className="sm:col-span-2 truncate">
                    <span className="text-[#626B78]">Content-Type: </span>
                    <span className="text-[#C8D0DB]">{analysis.probe.contentType ?? '—'}</span>
                  </div>
                  <div className="sm:col-span-2 truncate">
                    <span className="text-[#626B78]">URL: </span>
                    <span className="text-[#C8D0DB]">{analysis.probe.finalUrl ?? analysis.detection.url?.toString()}</span>
                  </div>
                </div>
              </AdvancedSection>
            </div>
          )}
        </section>
      )}

      {/* Ad slot placed strictly AFTER analysis results, never over controls */}
      {analysis && !result && (
        <YandexAdBlock blockId={YANDEX_ADS_ANALYSIS_BLOCK_ID} minHeight={96} className="mt-6" />
      )}

      {/* Hidden local file picker */}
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

      {/* Discreet recent history pills */}
      {history.length > 0 && !analysis && !analyzing && !result && (
        <div className="mt-10 flex flex-col items-center gap-2.5">
          <div className="flex items-center gap-3 text-[11px] text-[#626B78]">
            <span>{lang === 'ru' ? 'Недавние' : 'Recent'}</span>
            <button
              type="button"
              onClick={() => {
                clearHistory();
                setHistory([]);
              }}
              className="inline-flex items-center gap-1 hover:text-[#C8D0DB] cursor-pointer"
            >
              <Trash2 className="h-3 w-3" />
              {lang === 'ru' ? 'Очистить' : 'Clear'}
            </button>
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {history.slice(0, 4).map((item) => (
              <button
                key={`${item.url}-${item.timestamp}`}
                type="button"
                onClick={() => {
                  setUrlInput(item.url);
                  void runAnalysis(item.url);
                }}
                className="max-w-[260px] truncate rounded-full border border-[#222730] bg-[#0F1115] px-3 py-1 font-[var(--font-mono)] text-[10.5px] text-[#969DA8] hover:border-[#343D4B] hover:text-[#F4F6F8] transition-colors cursor-pointer"
              >
                {item.sourceName} · {item.url.replace(/^https?:\/\//, '')}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
