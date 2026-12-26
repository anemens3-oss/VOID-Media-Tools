import { useEffect, useState } from 'react';
import { Minimize2 } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, getExtension, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatBytes } from '@/lib/format';
import { runFFmpegCommand, terminateFFmpeg } from '@/lib/ffmpegClient';
import { useSeo } from '@/lib/seo';

export function VideoCompressorPage() {
  useSeo({
    title: 'Video Compressor',
    description: 'Reduce video file size locally with adjustable CRF quality and resolution scaling.',
    canonicalPath: '/video/compressor',
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [format, setFormat] = useState<'mp4' | 'webm'>('mp4');
  const [crf, setCrf] = useState(28);
  const [maxHeight, setMaxHeight] = useState(720); // 0 = original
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
    if (!selected.type.startsWith('video/')) {
      setError('Please select a valid video file.');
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

  const handleCompress = async () => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    setProgress(2);

    const inExt = getExtension(file.name) || 'mp4';
    const inputName = `comp_in.${inExt}`;
    const outputName = `comp_out.${format}`;
    const scaleFilter = maxHeight > 0 ? ['-vf', `scale=-2:'min(${maxHeight},ih)'`] : [];

    const args =
      format === 'mp4'
        ? ['-i', inputName, ...scaleFilter, '-c:v', 'libx264', '-preset', 'ultrafast', '-crf', String(crf), '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '96k', '-movflags', '+faststart', '-y', outputName]
        : ['-i', inputName, ...scaleFilter, '-c:v', 'libvpx', '-deadline', 'realtime', '-cpu-used', '6', '-crf', String(crf), '-b:v', crf >= 32 ? '600k' : '1100k', '-c:a', 'libopus', '-b:a', '96k', '-y', outputName];

    try {
      const { blob } = await runFFmpegCommand(
        file,
        inputName,
        outputName,
        args,
        format === 'mp4' ? 'video/mp4' : 'video/webm',
        setProgress,
        setStage,
      );
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: replaceExtension(file.name, format, '-compressed'),
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compression failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleCancel = () => {
    terminateFFmpeg();
    setProcessing(false);
    setProgress(0);
    setError('Compression cancelled.');
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setFile(null);
    setPreviewUrl(null);
    setResult(null);
    setError(null);
  };

  return (
    <ToolWorkspace
      category="video"
      title="Video Compressor"
      description="Shrink video files locally with adjustable CRF compression and optional resolution scaling."
      badge="Local · FFmpeg.wasm"
      error={error}
    >
      {!file && (
        <UploadZone
          accept="video/*"
          onFileSelect={handleSelect}
          title="Drop a video to compress"
          formatsLabel="MP4, WebM, MOV, MKV"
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
                <span>Original: {formatBytes(file.size)}</span>
                <button type="button" onClick={handleReset} className="font-sans hover:text-[#F4F6F8] cursor-pointer">
                  Change
                </button>
              </div>
            </div>
            {processing && (
              <ProgressIndicator
                progress={progress}
                stage={stage || 'Compressing video...'}
                fileName={file.name}
                onCancel={handleCancel}
              />
            )}
          </div>

          <div className="lg:col-span-5">
            <SettingsPanel
              title="Compression settings"
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleCompress}
                  iconLeft={<Minimize2 className="h-4 w-4" />}
                >
                  Compress video
                </Button>
              }
            >
              <SettingRow label="Output format">
                <FormatSelector<'mp4' | 'webm'>
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: 'mp4', label: 'MP4', note: 'H.264' },
                    { value: 'webm', label: 'WebM', note: 'VP8' },
                  ]}
                />
              </SettingRow>

              <SettingRow
                label="CRF compression level"
                valueLabel={`CRF ${crf}`}
                hint="Higher CRF values produce smaller files with lower visual detail (23–32 recommended)."
              >
                <input
                  type="range"
                  min={20}
                  max={36}
                  value={crf}
                  onChange={(e) => setCrf(Number(e.target.value))}
                  className="void-slider"
                />
              </SettingRow>

              <SettingRow label="Maximum height">
                <div className="grid grid-cols-4 gap-2">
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
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8]'
                      }`}
                    >
                      {opt.label}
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
          title="Compression complete"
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
