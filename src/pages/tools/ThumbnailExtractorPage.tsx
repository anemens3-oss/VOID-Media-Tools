import { useEffect, useRef, useState } from 'react';
import { Camera, Download, Grid } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatDuration, formatTimePrecise } from '@/lib/format';
import { canvasToBlob, IMAGE_MIME, type ImageFormat } from '@/lib/imageEngine';
import { useSeo } from '@/lib/seo';

interface CapturedFrame {
  id: string;
  time: number;
  url: string;
  blob: Blob;
  width: number;
  height: number;
  fileName: string;
}

export function ThumbnailExtractorPage() {
  useSeo({
    title: 'Thumbnail Extractor',
    description: 'Extract crisp high-resolution thumbnail frames from local video files in PNG, JPG, or WebP.',
    canonicalPath: '/images/thumbnail-extractor',
  });

  const videoRef = useRef<HTMLVideoElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [duration, setDuration] = useState(0);
  const [currentTime, setCurrentTime] = useState(0);
  const [dims, setDims] = useState<{ w: number; h: number }>({ w: 0, h: 0 });
  const [format, setFormat] = useState<ImageFormat>('png');
  const [frames, setFrames] = useState<CapturedFrame[]>([]);
  const [capturing, setCapturing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (videoUrl) URL.revokeObjectURL(videoUrl);
      frames.forEach((f) => URL.revokeObjectURL(f.url));
    };
  }, [videoUrl]);

  const handleSelect = (selected: File) => {
    setError(null);
    if (!selected.type.startsWith('video/')) {
      setError('Please select a valid video file (MP4, WebM, MOV, MKV).');
      return;
    }
    const sizeErr = validateFileSize(selected, FILE_LIMITS.VIDEO_LOCAL_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    frames.forEach((f) => URL.revokeObjectURL(f.url));
    setFrames([]);
    setFile(selected);
    setVideoUrl(URL.createObjectURL(selected));
    setCurrentTime(0);
  };

  const captureAtCurrent = async (timeOverride?: number): Promise<CapturedFrame | null> => {
    const video = videoRef.current;
    if (!video || !file) return null;

    if (typeof timeOverride === 'number') {
      await new Promise<void>((resolve) => {
        const onSeeked = () => {
          video.removeEventListener('seeked', onSeeked);
          resolve();
        };
        video.addEventListener('seeked', onSeeked);
        video.currentTime = Math.max(0, Math.min(duration || 0, timeOverride));
      });
    }

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas unavailable.');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const blob = await canvasToBlob(canvas, IMAGE_MIME[format], format === 'png' ? undefined : 0.92);
    const url = URL.createObjectURL(blob);
    const ext = format === 'jpeg' ? 'jpg' : format;
    const ts = video.currentTime.toFixed(1).replace('.', 's');
    return {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      time: video.currentTime,
      url,
      blob,
      width: canvas.width,
      height: canvas.height,
      fileName: replaceExtension(file.name, ext, `-thumb-${ts}`),
    };
  };

  const handleCaptureSingle = async () => {
    setError(null);
    setCapturing(true);
    try {
      const f = await captureAtCurrent();
      if (f) setFrames((prev) => [f, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to capture frame.');
    } finally {
      setCapturing(false);
    }
  };

  const handleCaptureBurst = async () => {
    if (!duration) return;
    setError(null);
    setCapturing(true);
    try {
      const collected: CapturedFrame[] = [];
      const count = 6;
      for (let i = 0; i < count; i++) {
        const t = (duration / (count + 1)) * (i + 1);
        const f = await captureAtCurrent(t);
        if (f) collected.push(f);
      }
      setFrames((prev) => [...collected, ...prev]);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to extract frames.');
    } finally {
      setCapturing(false);
    }
  };

  const handleReset = () => {
    if (videoUrl) URL.revokeObjectURL(videoUrl);
    frames.forEach((f) => URL.revokeObjectURL(f.url));
    setFrames([]);
    setFile(null);
    setVideoUrl(null);
    setDuration(0);
    setError(null);
  };

  return (
    <ToolWorkspace
      category="images"
      title="Thumbnail Extractor"
      description="Seek to the exact frame inside any local video and capture full-resolution thumbnails instantly."
      badge="Instant Local · Canvas API"
      error={error}
    >
      {!file && (
        <UploadZone
          accept="video/*"
          onFileSelect={handleSelect}
          title="Drop a video to extract thumbnails"
          formatsLabel="MP4, WebM, MOV, MKV"
          maxSizeBytes={FILE_LIMITS.VIDEO_LOCAL_MAX}
        />
      )}

      {file && videoUrl && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="lg:col-span-8 space-y-4">
              <div className="rounded-2xl border border-[#252B34] bg-[#08090B] overflow-hidden">
                <video
                  ref={videoRef}
                  src={videoUrl}
                  controls
                  playsInline
                  className="max-h-[420px] w-full bg-black object-contain"
                  onLoadedMetadata={(e) => {
                    const v = e.currentTarget;
                    setDuration(v.duration || 0);
                    setDims({ w: v.videoWidth, h: v.videoHeight });
                  }}
                  onTimeUpdate={(e) => setCurrentTime(e.currentTarget.currentTime)}
                />
              </div>

              <div className="rounded-xl border border-[#1E242E] bg-[#101216] p-4 space-y-2">
                <div className="flex items-center justify-between text-xs font-[var(--font-mono)] text-[#969DA8]">
                  <span>{formatTimePrecise(currentTime)}</span>
                  <span className="text-[#626B78]">{dims.w}×{dims.h}</span>
                  <span>{formatDuration(duration)}</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={duration || 1}
                  step={0.05}
                  value={currentTime}
                  onChange={(e) => {
                    const t = Number(e.target.value);
                    setCurrentTime(t);
                    if (videoRef.current) videoRef.current.currentTime = t;
                  }}
                  className="void-slider"
                />
              </div>
            </div>

            <div className="lg:col-span-4">
              <SettingsPanel
                title="Capture settings"
                subtitle="Full native video resolution."
                footer={
                  <div className="space-y-2.5">
                    <Button
                      variant="primary"
                      size="lg"
                      className="w-full"
                      loading={capturing}
                      onClick={handleCaptureSingle}
                      iconLeft={<Camera className="h-4 w-4" />}
                    >
                      Capture current frame
                    </Button>
                    <Button
                      variant="secondary"
                      size="md"
                      className="w-full"
                      disabled={capturing || !duration}
                      onClick={handleCaptureBurst}
                      iconLeft={<Grid className="h-4 w-4" />}
                    >
                      Auto-capture 6 frames
                    </Button>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="w-full pt-1 text-xs text-[#626B78] hover:text-[#F4F6F8] cursor-pointer"
                    >
                      Choose another video
                    </button>
                  </div>
                }
              >
                <SettingRow label="Output format">
                  <FormatSelector<ImageFormat>
                    value={format}
                    onChange={setFormat}
                    options={[
                      { value: 'png', label: 'PNG', note: 'Lossless' },
                      { value: 'jpeg', label: 'JPG', note: 'Compact' },
                      { value: 'webp', label: 'WebP', note: 'Modern' },
                    ]}
                  />
                </SettingRow>
                <p className="text-xs leading-relaxed text-[#626B78]">
                  Only process videos you own or have permission to use. All frames are rendered locally with no server upload.
                </p>
              </SettingsPanel>
            </div>
          </div>

          {frames.length > 0 && (
            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
                  Captured frames ({frames.length})
                </h2>
                <button
                  type="button"
                  onClick={() => {
                    frames.forEach((f) => URL.revokeObjectURL(f.url));
                    setFrames([]);
                  }}
                  className="text-xs text-[#626B78] hover:text-[#F4F6F8] cursor-pointer"
                >
                  Clear all
                </button>
              </div>
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {frames.map((frame) => (
                  <div
                    key={frame.id}
                    className="overflow-hidden rounded-2xl border border-[#252B34] bg-[#101216]"
                  >
                    <div className="aspect-video bg-[#08090B]">
                      <img src={frame.url} alt={frame.fileName} className="h-full w-full object-cover" />
                    </div>
                    <div className="flex items-center justify-between gap-2 p-3.5">
                      <div className="min-w-0">
                        <p className="font-[var(--font-mono)] text-xs text-[#F4F6F8]">
                          {formatTimePrecise(frame.time)}
                        </p>
                        <p className="font-[var(--font-mono)] text-[10px] text-[#626B78]">
                          {frame.width}×{frame.height}
                        </p>
                      </div>
                      <Button
                        variant="secondary"
                        size="sm"
                        onClick={() => triggerBlobDownload(frame.blob, frame.fileName)}
                        iconLeft={<Download className="h-3.5 w-3.5" />}
                      >
                        Save
                      </Button>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </ToolWorkspace>
  );
}
