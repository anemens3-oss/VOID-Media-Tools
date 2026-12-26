import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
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
import { formatBytes } from '@/lib/format';
import { runFFmpegCommand, terminateFFmpeg } from '@/lib/ffmpegClient';
import { useSeo } from '@/lib/seo';

type VideoFmt = 'mp4' | 'webm' | 'mov' | 'mkv';

const VIDEO_MIME: Record<VideoFmt, string> = {
  mp4: 'video/mp4',
  webm: 'video/webm',
  mov: 'video/quicktime',
  mkv: 'video/x-matroska',
};

export function VideoConverterPage() {
  useSeo({
    title: 'Video Converter',
    description: 'Convert videos between MP4, WebM, MOV, and MKV locally inside your browser using FFmpeg.wasm.',
    canonicalPath: '/video/converter',
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [format, setFormat] = useState<VideoFmt>('mp4');
  const [quality, setQuality] = useState<'high' | 'balanced' | 'compact'>('balanced');
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; fileName: string } | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [previewUrl, result?.url]);

  const handleSelect = (selected: File) => {
    setError(null);
    if (!selected.type.startsWith('video/') && !/\.(mp4|webm|mov|mkv|avi|m4v)$/i.test(selected.name)) {
      setError('Please select a valid video file (MP4, WebM, MOV, MKV, AVI).');
      return;
    }
    const sizeErr = validateFileSize(selected, FILE_LIMITS.VIDEO_FFMPEG_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);
    setFile(selected);
    setPreviewUrl(URL.createObjectURL(selected));
  };

  const handleConvert = async () => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    setProgress(2);

    const inExt = getExtension(file.name) || 'mp4';
    const inputName = `input.${inExt}`;
    const outputName = `output.${format}`;
    const crfMap = { high: '20', balanced: '24', compact: '30' };
    const crf = crfMap[quality];

    const args =
      format === 'webm'
        ? ['-i', inputName, '-c:v', 'libvpx', '-b:v', quality === 'high' ? '2M' : quality === 'balanced' ? '1.2M' : '700k', '-c:a', 'libvorbis', '-y', outputName]
        : ['-i', inputName, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', crf, '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '128k', '-y', outputName];

    try {
      const blob = await runFFmpegCommand(
        file,
        inputName,
        outputName,
        args,
        VIDEO_MIME[format],
        setProgress,
        setStage,
      );
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: replaceExtension(file.name, format, '-void'),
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
    setProcessing(false);
    setProgress(0);
    setError('Conversion cancelled.');
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
    setProgress(0);
  };

  return (
    <ToolWorkspace
      category="video"
      title="Video Converter"
      description="Convert video files between MP4, WebM, MOV, and MKV locally in your browser via FFmpeg WebAssembly."
      badge="Local · FFmpeg.wasm"
      error={error}
    >
      {!file && (
        <UploadZone
          accept="video/*"
          onFileSelect={handleSelect}
          title="Drop a video file to convert"
          formatsLabel="MP4, WebM, MOV, MKV, AVI"
          maxSizeBytes={FILE_LIMITS.VIDEO_FFMPEG_MAX}
        />
      )}

      {file && previewUrl && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#252B34] bg-[#08090B] overflow-hidden">
              <video src={previewUrl} controls playsInline className="max-h-[380px] w-full bg-black object-contain" />
            </div>
            <div className="flex items-center justify-between gap-2 rounded-xl border border-[#1E242E] bg-[#101216] px-4 py-3 text-xs font-[var(--font-mono)] text-[#969DA8]">
              <span className="truncate text-[#F4F6F8] max-w-[260px]">{file.name}</span>
              <div className="flex items-center gap-4">
                <span>{formatBytes(file.size)}</span>
                <button type="button" onClick={handleReset} className="font-sans hover:text-[#F4F6F8] cursor-pointer">
                  Change
                </button>
              </div>
            </div>

            {processing && (
              <ProgressIndicator
                progress={progress}
                stage={stage || 'Processing video...'}
                detail="First conversion downloads the ~30 MB FFmpeg.wasm engine from CDN once."
                fileName={file.name}
                onCancel={handleCancel}
              />
            )}
          </div>

          <div className="lg:col-span-5">
            <SettingsPanel
              title="Conversion settings"
              subtitle="Single-threaded local transcoding for maximum compatibility."
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleConvert}
                  iconLeft={<RefreshCw className="h-4 w-4" />}
                >
                  Convert to {format.toUpperCase()}
                </Button>
              }
            >
              <SettingRow label="Output format">
                <FormatSelector<VideoFmt>
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: 'mp4', label: 'MP4', note: 'H.264' },
                    { value: 'webm', label: 'WebM', note: 'VP8' },
                    { value: 'mov', label: 'MOV', note: 'QuickTime' },
                    { value: 'mkv', label: 'MKV', note: 'Matroska' },
                  ]}
                />
              </SettingRow>

              <SettingRow label="Quality preset">
                <div className="grid grid-cols-3 gap-2">
                  {(['high', 'balanced', 'compact'] as const).map((q) => (
                    <button
                      key={q}
                      type="button"
                      onClick={() => setQuality(q)}
                      className={`rounded-lg border py-2 text-xs font-medium capitalize cursor-pointer transition-colors ${
                        quality === q
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8] hover:text-[#F4F6F8]'
                      }`}
                    >
                      {q}
                    </button>
                  ))}
                </div>
              </SettingRow>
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
