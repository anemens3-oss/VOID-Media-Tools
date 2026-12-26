import { useEffect, useRef, useState } from 'react';
import { GIFEncoder, quantize, applyPalette } from 'gifenc';
import { Film } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow } from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatTimePrecise } from '@/lib/format';
import { useSeo } from '@/lib/seo';

export function VideoToGifPage() {
  useSeo({
    title: 'Video to GIF',
    description: 'Convert video segments into smooth animated GIFs instantly in your browser with zero uploads.',
    canonicalPath: '/video/to-gif',
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const cancelRef = useRef(false);
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [startSec, setStartSec] = useState(0);
  const [endSec, setEndSec] = useState(4);
  const [fps, setFps] = useState(10);
  const [width, setWidth] = useState(480);
  const [maxColors, setMaxColors] = useState(128);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; fileName: string; frames: number } | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [videoUrl, result?.url]);

  const handleSelect = (selected: File) => {
    setError(null);
    if (!selected.type.startsWith('video/')) {
      setError('Please select a valid video file.');
      return;
    }
    const sizeErr = validateFileSize(selected, FILE_LIMITS.GIF_VIDEO_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);
    setFile(selected);
    setVideoUrl(URL.createObjectURL(selected));
    setStartSec(0);
  };

  const handleConvert = async () => {
    const video = videoRef.current;
    if (!file || !video || !duration) return;

    const clipLen = Math.max(0.2, endSec - startSec);
    if (clipLen > 15) {
      setError('For smooth browser memory performance, keep GIF clips to 15 seconds or shorter.');
      return;
    }

    setError(null);
    setProcessing(true);
    setProgress(2);
    cancelRef.current = false;

    try {
      const targetW = Math.min(width, video.videoWidth || width);
      const targetH = Math.max(
        1,
        Math.round(((video.videoHeight || 1) / (video.videoWidth || 1)) * targetW),
      );
      const totalFrames = Math.max(2, Math.floor(clipLen * fps));
      const delayMs = Math.round(1000 / fps);

      const canvas = document.createElement('canvas');
      canvas.width = targetW;
      canvas.height = targetH;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      if (!ctx) throw new Error('Canvas context unavailable.');

      const gif = GIFEncoder();

      for (let i = 0; i < totalFrames; i++) {
        if (cancelRef.current) {
          setError('GIF generation cancelled.');
          setProcessing(false);
          return;
        }

        const t = startSec + (i / fps);
        await new Promise<void>((resolve) => {
          const onSeeked = () => {
            video.removeEventListener('seeked', onSeeked);
            resolve();
          };
          video.addEventListener('seeked', onSeeked);
          video.currentTime = Math.min(duration, t);
        });

        ctx.drawImage(video, 0, 0, targetW, targetH);
        const imageData = ctx.getImageData(0, 0, targetW, targetH);
        const palette = quantize(imageData.data, maxColors, { format: 'rgb444' });
        const index = applyPalette(imageData.data, palette, 'rgb444');
        gif.writeFrame(index, targetW, targetH, {
          palette,
          delay: delayMs,
          repeat: 0,
        });

        setProgress(Math.round(((i + 1) / totalFrames) * 95));
      }

      gif.finish();
      const bytes = gif.bytes();
      const blob = new Blob([new Uint8Array(bytes)], { type: 'image/gif' });
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: replaceExtension(file.name, 'gif', '-void'),
        frames: totalFrames,
      });
      setProgress(100);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'GIF encoding failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    cancelRef.current = true;
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setFile(null);
    setVideoUrl(null);
    setResult(null);
    setDuration(0);
    setError(null);
    setProgress(0);
  };

  return (
    <ToolWorkspace
      category="video"
      title="Video to GIF"
      description="Convert video moments into crisp animated GIFs instantaneously using our pure local GIF encoder."
      badge="Instant Local · gifenc + Canvas"
      error={error}
    >
      {!file && (
        <UploadZone
          accept="video/*"
          onFileSelect={handleSelect}
          title="Drop a video to convert to GIF"
          formatsLabel="MP4, WebM, MOV"
          maxSizeBytes={FILE_LIMITS.GIF_VIDEO_MAX}
        />
      )}

      {file && videoUrl && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#252B34] bg-[#08090B] overflow-hidden">
              <video
                ref={videoRef}
                src={videoUrl}
                controls
                muted
                playsInline
                className="max-h-[380px] w-full bg-black object-contain"
                onLoadedMetadata={(e) => {
                  const d = e.currentTarget.duration || 0;
                  setDuration(d);
                  setEndSec(Number(Math.min(4, d).toFixed(1)));
                }}
              />
            </div>

            {processing && (
              <ProgressIndicator
                progress={progress}
                stage="Sampling frames & quantizing GIF palette..."
                fileName={file.name}
                onCancel={() => {
                  cancelRef.current = true;
                }}
              />
            )}
          </div>

          <div className="lg:col-span-5">
            <SettingsPanel
              title="GIF settings"
              subtitle={`Clip length: ${Math.max(0, endSec - startSec).toFixed(1)}s`}
              footer={
                <div className="space-y-2">
                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    loading={processing}
                    onClick={handleConvert}
                    iconLeft={<Film className="h-4 w-4" />}
                  >
                    Create GIF
                  </Button>
                  <button
                    type="button"
                    onClick={handleReset}
                    className="w-full pt-1 text-xs text-[#626B78] hover:text-[#F4F6F8] cursor-pointer"
                  >
                    Change video
                  </button>
                </div>
              }
            >
              <SettingRow label="Start time" valueLabel={formatTimePrecise(startSec)}>
                <input
                  type="range"
                  min={0}
                  max={Math.max(0.1, endSec - 0.3)}
                  step={0.1}
                  value={startSec}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setStartSec(v);
                    if (videoRef.current) videoRef.current.currentTime = v;
                  }}
                  className="void-slider"
                />
              </SettingRow>

              <SettingRow label="End time" valueLabel={formatTimePrecise(endSec)}>
                <input
                  type="range"
                  min={Math.min(duration || 1, startSec + 0.3)}
                  max={duration || 1}
                  step={0.1}
                  value={endSec}
                  onChange={(e) => {
                    const v = Number(e.target.value);
                    setEndSec(v);
                    if (videoRef.current) videoRef.current.currentTime = v;
                  }}
                  className="void-slider"
                />
              </SettingRow>

              <SettingRow label="Frame rate" valueLabel={`${fps} FPS`}>
                <div className="grid grid-cols-4 gap-2">
                  {[6, 10, 12, 15].map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setFps(f)}
                      className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs cursor-pointer ${
                        fps === f
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8]'
                      }`}
                    >
                      {f}
                    </button>
                  ))}
                </div>
              </SettingRow>

              <SettingRow label="Output width" valueLabel={`${width} px`}>
                <div className="grid grid-cols-3 gap-2">
                  {[320, 480, 640].map((w) => (
                    <button
                      key={w}
                      type="button"
                      onClick={() => setWidth(w)}
                      className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs cursor-pointer ${
                        width === w
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8]'
                      }`}
                    >
                      {w}px
                    </button>
                  ))}
                </div>
              </SettingRow>

              <SettingRow label="Palette colors" valueLabel={`${maxColors}`}>
                <div className="grid grid-cols-3 gap-2">
                  {[64, 128, 256].map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setMaxColors(c)}
                      className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs cursor-pointer ${
                        maxColors === c
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8]'
                      }`}
                    >
                      {c}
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
          title="GIF created"
          fileName={result.fileName}
          outputSize={result.blob.size}
          originalSize={file.size}
          mimeType="image/gif"
          extraMeta={[
            { label: 'Frames', value: String(result.frames) },
            { label: 'FPS', value: String(fps) },
          ]}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={handleReset}
          preview={
            <img src={result.url} alt={result.fileName} className="max-h-[360px] rounded-lg object-contain" />
          }
        />
      )}
    </ToolWorkspace>
  );
}
