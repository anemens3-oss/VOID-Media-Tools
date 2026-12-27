import { useEffect, useState } from 'react';
import { CheckCircle2, Loader2, RefreshCw } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import {
  AdvancedSection,
  FormatSelector,
  SettingRow,
  SettingsPanel,
} from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import {
  FILE_LIMITS,
  getExtension,
  replaceExtension,
  triggerBlobDownload,
  validateFileSize,
} from '@/lib/files';
import { formatBytes, formatDuration } from '@/lib/format';
import {
  buildVideoConvertArgs,
  detectWebCodecsSupport,
  getEngineStatus,
  preloadFFmpeg,
  runFFmpegCommand,
  terminateFFmpeg,
  type ConversionStage,
  type EngineStatus,
  type VideoQualityProfile,
} from '@/lib/ffmpegClient';
import { sniffVideoContainer } from '@/lib/videoMetadataParser';
import { useSeo } from '@/lib/seo';

type VideoFmt = 'mp4' | 'webm' | 'mov' | 'mkv';

const VIDEO_MIME: Record<VideoFmt, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
};

const PROFILE_META: Record<VideoQualityProfile, { label: string; hint: string; webmNote: string }> = {
  fast: {
    label: 'Fast',
    hint: 'Prioritizes speed. Best for quick shares and previews.',
    webmNote: 'VP8 realtime (cpu-used 8)',
  },
  balanced: {
    label: 'Balanced',
    hint: 'Good visual clarity with reasonable conversion time.',
    webmNote: 'VP8 realtime (cpu-used 5)',
  },
  high: {
    label: 'High quality',
    hint: 'Sharper compression efficiency. Slower in browser.',
    webmNote: 'VP9 (cpu-used 4, CRF 30)',
  },
};

export function VideoConverterPage({ embedded = false }: { embedded?: boolean } = {}) {
  useSeo({
    title: 'Конвертер видео онлайн — MP4, WebM, MOV, MKV',
    description: 'Конвертируйте видео между MP4, WebM, MOV и MKV локально в браузере с выбором профиля скорости и качества.',
    canonicalPath: '/video/converter',
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [fileMeta, setFileMeta] = useState<{
    width: number;
    height: number;
    duration: number;
    container: string;
    codecs: string[];
  } | null>(null);

  const [format, setFormat] = useState<VideoFmt>('webm');
  const [profile, setProfile] = useState<VideoQualityProfile>('fast');
  const [maxHeight, setMaxHeight] = useState(0);
  const [audioMode, setAudioMode] = useState<'auto' | 'encode' | 'mute'>('auto');

  const [engineStatus, setEngineStatus] = useState<EngineStatus>(getEngineStatus());
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<ConversionStage>('Reading video');
  const [elapsedSec, setElapsedSec] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    fileName: string;
    elapsedMs: number;
  } | null>(null);

  const hasWebCodecs = detectWebCodecsSupport();

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [previewUrl, result?.url]);

  useEffect(() => {
    if (!processing) return;
    const started = Date.now();
    const timer = window.setInterval(() => {
      setElapsedSec(Math.floor((Date.now() - started) / 1000));
    }, 500);
    return () => window.clearInterval(timer);
  }, [processing]);

  const handleSelect = async (selected: File) => {
    setError(null);
    if (!selected.type.startsWith('video/') && !/\.(mp4|webm|mov|mkv|avi|m4v)$/i.test(selected.name)) {
      setError('Please select a valid video file (MP4, WebM, MOV, MKV, or AVI).');
      return;
    }
    const sizeErr = validateFileSize(selected, FILE_LIMITS.VIDEO_FFMPEG_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }

    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    const url = URL.createObjectURL(selected);
    setResult(null);
    setFile(selected);
    setPreviewUrl(url);

    // Default target intelligently: MP4 -> WebM, others -> MP4
    const ext = getExtension(selected.name);
    if (ext === 'webm') setFormat('mp4');
    else setFormat('webm');

    // Read real metadata immediately
    try {
      const [binary, videoInfo] = await Promise.all([
        sniffVideoContainer(selected),
        new Promise<{ width: number; height: number; duration: number }>((resolve) => {
          const v = document.createElement('video');
          v.preload = 'metadata';
          v.onloadedmetadata = () =>
            resolve({
              width: v.videoWidth,
              height: v.videoHeight,
              duration: Number.isFinite(v.duration) ? v.duration : 0,
            });
          v.onerror = () => resolve({ width: 0, height: 0, duration: 0 });
          v.src = url;
        }),
      ]);
      setFileMeta({
        ...videoInfo,
        container: binary.container,
        codecs: binary.codecsDetected,
      });
    } catch {
      setFileMeta(null);
    }

    // Begin warming up FFmpeg in the background without blocking UI
    if (getEngineStatus() === 'idle') {
      void preloadFFmpeg(setEngineStatus).catch(() => {
        // Error surfaced cleanly if user tries to convert
      });
    }
  };

  const handleConvert = async () => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    setProgress(0);
    setElapsedSec(0);
    setStage('Reading video');

    const inExt = getExtension(file.name) || 'mp4';
    const inputName = `in_${Date.now()}.${inExt}`;
    const outputName = `out_${Date.now()}.${format}`;

    const args = buildVideoConvertArgs({
      inputName,
      outputName,
      format,
      profile,
      maxHeight,
      audioMode,
      detectedCodecs: fileMeta?.codecs ?? [],
    });

    try {
      const { blob, elapsedMs } = await runFFmpegCommand(
        file,
        inputName,
        outputName,
        args,
        VIDEO_MIME[format],
        setProgress,
        setStage,
        setEngineStatus,
      );
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: replaceExtension(file.name, format, `-${profile}`),
        elapsedMs,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Video conversion failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    terminateFFmpeg();
    setEngineStatus('idle');
    setProcessing(false);
    setProgress(0);
    setError('Conversion cancelled.');
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setFile(null);
    setPreviewUrl(null);
    setFileMeta(null);
    setResult(null);
    setError(null);
    setProgress(0);
    setElapsedSec(0);
  };

  return (
    <ToolWorkspace
      category="video"
      title="Конвертер видео"
      description="Преобразуйте видео в другой формат локально прямо в браузере."
      badge="FFmpeg.wasm · Локально"
      error={error}
      embedded={embedded}
    >
      {/* Engine preparation banner — separate from conversion progress */}
      {engineStatus === 'loading' && (
        <div className="flex items-center gap-2.5 rounded-lg border border-[#222730] bg-[#0F1115] px-3.5 py-2.5 text-xs text-[#C8D0DB]">
          <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4C8DFF]" />
          <span>Подготовка видеодвижка (кэшируется после первой загрузки)...</span>
        </div>
      )}
      {engineStatus === 'ready' && file && !processing && !result && (
        <div className="flex items-center justify-between gap-2 rounded-lg border border-[#1E3327] bg-[#0D1611] px-3.5 py-2 text-xs text-[#86EFAC]">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="h-3.5 w-3.5" />
            Готово к конвертации
          </span>
          <span className="font-[var(--font-mono)] text-[10.5px] text-[#5F6775]">
            Engine: FFmpeg.wasm{hasWebCodecs ? ' (WebCodecs доступен)' : ''}
          </span>
        </div>
      )}

      {/* Step 1: Select file */}
      {!file && (
        <UploadZone
          accept="video/*"
          onFileSelect={handleSelect}
          title="Перетащите видео сюда"
          subtitle="или выберите файл с устройства"
          formatsLabel="MP4, WebM, MOV, MKV, AVI"
          maxSizeBytes={FILE_LIMITS.VIDEO_FFMPEG_MAX}
        />
      )}

      {/* Step 2–4: File info + Output + Profile + Advanced */}
      {file && previewUrl && !result && (
        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="overflow-hidden rounded-xl border border-[#222730] bg-[#090A0C]">
              <video
                src={previewUrl}
                controls
                playsInline
                className="max-h-[360px] w-full bg-black object-contain"
              />
            </div>

            {/* Real input metadata strip */}
            <div className="rounded-xl border border-[#222730] bg-[#0F1115] p-3.5">
              <div className="flex items-center justify-between gap-3 border-b border-[#1A1E26] pb-2.5">
                <p className="truncate font-[var(--font-mono)] text-xs text-[#F2F4F7]">{file.name}</p>
                <button
                  type="button"
                  onClick={handleReset}
                  className="text-xs text-[#9098A6] hover:text-[#F2F4F7] shrink-0 cursor-pointer"
                >
                  Change file
                </button>
              </div>
              <div className="mt-2.5 grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#5F6775]">Format</span>
                  <span className="font-[var(--font-mono)] text-[#C8D0DB]">
                    {getExtension(file.name).toUpperCase() || fileMeta?.container || '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#5F6775]">Resolution</span>
                  <span className="font-[var(--font-mono)] text-[#C8D0DB]">
                    {fileMeta && fileMeta.width ? `${fileMeta.width}×${fileMeta.height}` : 'Reading...'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#5F6775]">Duration</span>
                  <span className="font-[var(--font-mono)] text-[#C8D0DB]">
                    {fileMeta && fileMeta.duration ? formatDuration(fileMeta.duration) : '—'}
                  </span>
                </div>
                <div>
                  <span className="block text-[10px] uppercase tracking-wider text-[#5F6775]">Size</span>
                  <span className="font-[var(--font-mono)] text-[#C8D0DB]">{formatBytes(file.size)}</span>
                </div>
              </div>
            </div>

            {processing && (
              <ProgressIndicator
                progress={progress}
                stage={stage}
                detail={`Elapsed: ${elapsedSec}s · Profile: ${PROFILE_META[profile].label}`}
                fileName={file.name}
                onCancel={handleCancel}
              />
            )}
          </div>

          <div className="lg:col-span-5">
            <SettingsPanel
              title="Output settings"
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleConvert}
                  iconLeft={<RefreshCw className="h-4 w-4" />}
                >
                  {engineStatus === 'loading' ? 'Preparing engine & converting...' : 'Convert video'}
                </Button>
              }
            >
              <SettingRow label="Convert to">
                <FormatSelector<VideoFmt>
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: 'mp4', label: 'MP4', note: 'Universal' },
                    { value: 'webm', label: 'WebM', note: 'Web' },
                    { value: 'mov', label: 'MOV', note: 'Apple' },
                    { value: 'mkv', label: 'MKV', note: 'Container' },
                  ]}
                />
              </SettingRow>

              <SettingRow
                label="Quality"
                hint={
                  format === 'webm'
                    ? `${PROFILE_META[profile].hint} Engine codec: ${PROFILE_META[profile].webmNote}.`
                    : PROFILE_META[profile].hint
                }
              >
                <div className="grid grid-cols-3 gap-1.5">
                  {(['fast', 'balanced', 'high'] as const).map((p) => (
                    <button
                      key={p}
                      type="button"
                      onClick={() => setProfile(p)}
                      className={`rounded-lg border py-2 text-xs font-medium cursor-pointer transition-colors ${
                        profile === p
                          ? 'border-[#4C8DFF] bg-[#4C8DFF]/10 text-[#F2F4F7]'
                          : 'border-[#222730] bg-[#14171D] text-[#9098A6] hover:border-[#323946] hover:text-[#F2F4F7]'
                      }`}
                    >
                      {PROFILE_META[p].label}
                    </button>
                  ))}
                </div>
              </SettingRow>

              {/* Progressive disclosure for technical options */}
              <AdvancedSection title="Advanced settings">
                <SettingRow label="Resolution limit">
                  <div className="grid grid-cols-4 gap-1.5">
                    {[
                      { label: 'Orig', val: 0 },
                      { label: '1080p', val: 1080 },
                      { label: '720p', val: 720 },
                      { label: '480p', val: 480 },
                    ].map((opt) => (
                      <button
                        key={opt.val}
                        type="button"
                        onClick={() => setMaxHeight(opt.val)}
                        className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs cursor-pointer transition-colors ${
                          maxHeight === opt.val
                            ? 'border-[#4C8DFF] bg-[#4C8DFF]/10 text-[#F2F4F7]'
                            : 'border-[#222730] bg-[#14171D] text-[#9098A6]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </SettingRow>

                <SettingRow
                  label="Audio handling"
                  hint="Auto copies compatible audio tracks without re-encoding to save time."
                >
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { v: 'auto' as const, label: 'Auto' },
                      { v: 'encode' as const, label: 'Re-encode' },
                      { v: 'mute' as const, label: 'Mute' },
                    ].map((opt) => (
                      <button
                        key={opt.v}
                        type="button"
                        onClick={() => setAudioMode(opt.v)}
                        className={`rounded-lg border py-1.5 text-xs font-medium cursor-pointer transition-colors ${
                          audioMode === opt.v
                            ? 'border-[#4C8DFF] bg-[#4C8DFF]/10 text-[#F2F4F7]'
                            : 'border-[#222730] bg-[#14171D] text-[#9098A6]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </SettingRow>

                <div className="rounded-lg border border-[#1D2129] bg-[#0B0D10] p-3 text-[11px] leading-relaxed text-[#9098A6] space-y-1">
                  <p>
                    <strong className="text-[#C8D0DB]">Video codec:</strong>{' '}
                    {format === 'webm'
                      ? profile === 'high'
                        ? 'VP9 (libvpx-vp9)'
                        : 'VP8 (libvpx realtime)'
                      : 'H.264 (libx264)'}
                  </p>
                  <p>
                    <strong className="text-[#C8D0DB]">Audio codec:</strong>{' '}
                    {audioMode === 'mute' ? 'Removed' : format === 'webm' ? 'Opus (or copy)' : 'AAC (or copy)'}
                  </p>
                </div>
              </AdvancedSection>
            </SettingsPanel>
          </div>
        </div>
      )}

      {result && file && (
        <ResultPanel
          title="Video converted"
          fileName={result.fileName}
          outputSize={result.blob.size}
          originalSize={file.size}
          mimeType={result.blob.type}
          extraMeta={[
            { label: 'Profile', value: PROFILE_META[profile].label },
            { label: 'Time', value: `${(result.elapsedMs / 1000).toFixed(1)}s` },
          ]}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={handleReset}
          preview={
            <video src={result.url} controls playsInline className="max-h-[360px] w-full rounded-lg bg-black object-contain" />
          }
        />
      )}
    </ToolWorkspace>
  );
}
