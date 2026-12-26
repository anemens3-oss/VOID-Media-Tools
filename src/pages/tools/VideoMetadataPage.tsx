import { useEffect, useState } from 'react';
import { RotateCcw } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, getExtension, validateFileSize } from '@/lib/files';
import { formatBitrate, formatBytes, formatDuration, formatRatio } from '@/lib/format';
import { sniffVideoContainer } from '@/lib/videoMetadataParser';
import { useSeo } from '@/lib/seo';

interface VideoMeta {
  fileName: string;
  size: number;
  mime: string;
  extension: string;
  duration: number;
  width: number;
  height: number;
  bitrateBps: number;
  container: string;
  brand?: string;
  codecs: string[];
  previewUrl: string;
  lastModified: string;
}

export function VideoMetadataPage() {
  useSeo({
    title: 'Video Metadata',
    description: 'Inspect video resolution, duration, aspect ratio, container, codec signatures, and bitrate locally.',
    canonicalPath: '/video/metadata',
  });

  const [meta, setMeta] = useState<VideoMeta | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (meta?.previewUrl) URL.revokeObjectURL(meta.previewUrl);
    };
  }, [meta?.previewUrl]);

  const handleSelect = async (file: File) => {
    setError(null);
    const sizeErr = validateFileSize(file, FILE_LIMITS.VIDEO_LOCAL_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }

    const url = URL.createObjectURL(file);
    try {
      const [binaryInfo, videoInfo] = await Promise.all([
        sniffVideoContainer(file),
        new Promise<{ duration: number; width: number; height: number }>((resolve, reject) => {
          const v = document.createElement('video');
          v.preload = 'metadata';
          v.onloadedmetadata = () => {
            resolve({
              duration: Number.isFinite(v.duration) ? v.duration : 0,
              width: v.videoWidth,
              height: v.videoHeight,
            });
          };
          v.onerror = () => reject(new Error('Browser could not read metadata from this video file.'));
          v.src = url;
        }),
      ]);

      const bitrateBps = videoInfo.duration > 0 ? (file.size * 8) / videoInfo.duration : 0;
      if (meta?.previewUrl) URL.revokeObjectURL(meta.previewUrl);
      setMeta({
        fileName: file.name,
        size: file.size,
        mime: file.type || 'Unknown',
        extension: getExtension(file.name).toUpperCase() || '—',
        duration: videoInfo.duration,
        width: videoInfo.width,
        height: videoInfo.height,
        bitrateBps,
        container: binaryInfo.container,
        brand: binaryInfo.brand,
        codecs: binaryInfo.codecsDetected,
        previewUrl: url,
        lastModified: new Date(file.lastModified).toISOString().slice(0, 10),
      });
    } catch (err) {
      URL.revokeObjectURL(url);
      setError(err instanceof Error ? err.message : 'Unable to inspect video file.');
    }
  };

  const handleReset = () => {
    if (meta?.previewUrl) URL.revokeObjectURL(meta.previewUrl);
    setMeta(null);
    setError(null);
  };

  return (
    <ToolWorkspace
      category="video"
      title="Video Metadata"
      description="Inspect resolution, duration, aspect ratio, container format, codec signatures, and average bitrate locally."
      badge="Instant Local · Binary Parser"
      error={error}
    >
      {!meta && (
        <UploadZone
          accept="video/*"
          onFileSelect={handleSelect}
          title="Drop a video file to inspect"
          formatsLabel="MP4, WebM, MOV, MKV, AVI"
          maxSizeBytes={FILE_LIMITS.VIDEO_LOCAL_MAX}
        />
      )}

      {meta && (
        <div className="space-y-6 animate-void-fade-up">
          <div className="rounded-2xl border border-[#252B34] bg-[#101216] overflow-hidden">
            <div className="grid grid-cols-1 lg:grid-cols-12">
              <div className="lg:col-span-5 bg-[#08090B] flex items-center justify-center p-4 border-b lg:border-b-0 lg:border-r border-[#1E242E]">
                <video src={meta.previewUrl} controls playsInline className="max-h-[300px] w-full rounded-lg bg-black object-contain" />
              </div>
              <div className="lg:col-span-7 p-6 space-y-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="font-[var(--font-mono)] text-xs uppercase tracking-wider text-[#4C8DFF]">
                      {meta.container}
                    </p>
                    <h2 className="mt-1 truncate font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
                      {meta.fileName}
                    </h2>
                  </div>
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={handleReset}
                    iconLeft={<RotateCcw className="h-3.5 w-3.5" />}
                  >
                    Inspect another
                  </Button>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
                  {[
                    { label: 'Resolution', value: meta.width && meta.height ? `${meta.width} × ${meta.height}` : 'Unknown' },
                    { label: 'Aspect Ratio', value: formatRatio(meta.width, meta.height) },
                    { label: 'Duration', value: formatDuration(meta.duration) },
                    { label: 'File Size', value: formatBytes(meta.size) },
                    { label: 'Avg. Bitrate', value: formatBitrate(meta.bitrateBps) },
                    { label: 'Extension', value: meta.extension },
                    { label: 'MIME Type', value: meta.mime },
                    { label: 'Brand', value: meta.brand || '—' },
                    { label: 'Modified', value: meta.lastModified },
                  ].map((item) => (
                    <div key={item.label} className="rounded-xl border border-[#1E242E] bg-[#0B0D10] p-3">
                      <p className="text-[10px] uppercase tracking-wider text-[#626B78]">{item.label}</p>
                      <p className="mt-1 truncate font-[var(--font-mono)] text-xs text-[#F4F6F8]">{item.value}</p>
                    </div>
                  ))}
                </div>

                <div className="pt-1">
                  <p className="text-[10px] uppercase tracking-wider text-[#626B78]">Detected Codec Signatures</p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {meta.codecs.length > 0 ? (
                      meta.codecs.map((codec) => (
                        <span
                          key={codec}
                          className="rounded-md border border-[#253B5E] bg-[#121C2B] px-2.5 py-1 font-[var(--font-mono)] text-[11px] text-[#C8D0DB]"
                        >
                          {codec}
                        </span>
                      ))
                    ) : (
                      <span className="text-xs text-[#626B78]">
                        No codec markers found in the first 256 KB header slice.
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolWorkspace>
  );
}
