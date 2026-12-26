import { useEffect, useState } from 'react';
import { Lock, Maximize2, Unlock } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatBytes } from '@/lib/format';
import { loadImageDimensions, renderImageTransform, type ImageFormat } from '@/lib/imageEngine';
import { useSeo } from '@/lib/seo';

const PRESETS = [
  { label: 'HD 1080p', w: 1920, h: 1080 },
  { label: 'YouTube Thumb', w: 1280, h: 720 },
  { label: 'Instagram Square', w: 1080, h: 1080 },
  { label: 'IG Story / Reel', w: 1080, h: 1920 },
  { label: 'Open Graph', w: 1200, h: 630 },
];

export function ImageResizerPage() {
  useSeo({
    title: 'Image Resizer',
    description: 'Resize images to exact pixel dimensions, percentages, or presets locally in your browser.',
    canonicalPath: '/images/resizer',
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [origDims, setOrigDims] = useState<{ width: number; height: number } | null>(null);
  const [width, setWidth] = useState(1280);
  const [height, setHeight] = useState(720);
  const [lockAspect, setLockAspect] = useState(true);
  const [format, setFormat] = useState<ImageFormat>('webp');
  const [quality, setQuality] = useState(90);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string; fileName: string; width: number; height: number } | null>(null);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [previewUrl, result?.url]);

  const handleSelect = async (selected: File) => {
    setError(null);
    if (!selected.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    const sizeErr = validateFileSize(selected, FILE_LIMITS.IMAGE_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    try {
      const info = await loadImageDimensions(selected);
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (result?.url) URL.revokeObjectURL(result.url);
      setResult(null);
      setFile(selected);
      setPreviewUrl(info.url);
      setOrigDims({ width: info.width, height: info.height });
      setWidth(info.width);
      setHeight(info.height);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load image.');
    }
  };

  const handleWidthChange = (nextW: number) => {
    const safe = Math.max(1, Math.min(10000, Math.round(nextW || 1)));
    setWidth(safe);
    if (lockAspect && origDims) {
      setHeight(Math.max(1, Math.round((safe * origDims.height) / origDims.width)));
    }
  };

  const handleHeightChange = (nextH: number) => {
    const safe = Math.max(1, Math.min(10000, Math.round(nextH || 1)));
    setHeight(safe);
    if (lockAspect && origDims) {
      setWidth(Math.max(1, Math.round((safe * origDims.width) / origDims.height)));
    }
  };

  const applyScale = (factor: number) => {
    if (!origDims) return;
    setWidth(Math.max(1, Math.round(origDims.width * factor)));
    setHeight(Math.max(1, Math.round(origDims.height * factor)));
  };

  const handleResize = async () => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    try {
      const out = await renderImageTransform(file, {
        format,
        quality: quality / 100,
        width,
        height,
        background: format === 'jpeg' ? '#08090B' : undefined,
      });
      if (result?.url) URL.revokeObjectURL(result.url);
      const url = URL.createObjectURL(out.blob);
      const ext = format === 'jpeg' ? 'jpg' : format;
      setResult({
        blob: out.blob,
        url,
        fileName: replaceExtension(file.name, ext, `-${out.width}x${out.height}`),
        width: out.width,
        height: out.height,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Resize failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setFile(null);
    setPreviewUrl(null);
    setOrigDims(null);
    setResult(null);
    setError(null);
  };

  return (
    <ToolWorkspace
      category="images"
      title="Image Resizer"
      description="Resize images to exact pixel dimensions, percentages, or common presets with aspect ratio lock."
      badge="Instant Local · Canvas API"
      error={error}
    >
      {!file && (
        <UploadZone
          accept="image/*"
          onFileSelect={handleSelect}
          title="Drop an image to resize"
          formatsLabel="PNG, JPG, WebP, AVIF"
          maxSizeBytes={FILE_LIMITS.IMAGE_MAX}
        />
      )}

      {file && previewUrl && origDims && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#252B34] bg-[#0C0E12] p-4 flex items-center justify-center min-h-[280px]">
              <img src={previewUrl} alt={file.name} className="max-h-[380px] rounded-lg object-contain" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E242E] bg-[#101216] px-4 py-3 text-xs font-[var(--font-mono)] text-[#969DA8]">
              <span className="text-[#F4F6F8] truncate max-w-[240px]">{file.name}</span>
              <div className="flex items-center gap-4">
                <span>Original: {origDims.width}×{origDims.height}</span>
                <span>{formatBytes(file.size)}</span>
                <button type="button" onClick={handleReset} className="font-sans hover:text-[#F4F6F8] cursor-pointer">
                  Change
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SettingsPanel
              title="Dimensions & format"
              subtitle={`Target: ${width} × ${height} px`}
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleResize}
                  iconLeft={<Maximize2 className="h-4 w-4" />}
                >
                  Resize to {width}×{height}
                </Button>
              }
            >
              <div className="grid grid-cols-[1fr_auto_1fr] items-end gap-2">
                <SettingRow label="Width (px)">
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={width}
                    onChange={(e) => handleWidthChange(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-[#252B34] bg-[#151920] px-3 font-[var(--font-mono)] text-sm text-[#F4F6F8] focus:border-[#4C8DFF] focus:outline-none"
                  />
                </SettingRow>
                <button
                  type="button"
                  onClick={() => setLockAspect((v) => !v)}
                  title={lockAspect ? 'Aspect ratio locked' : 'Aspect ratio unlocked'}
                  className={`h-10 w-10 rounded-xl border flex items-center justify-center transition-colors cursor-pointer ${
                    lockAspect
                      ? 'border-[#4C8DFF]/60 bg-[#4C8DFF]/10 text-[#4C8DFF]'
                      : 'border-[#252B34] bg-[#151920] text-[#626B78]'
                  }`}
                >
                  {lockAspect ? <Lock className="h-4 w-4" /> : <Unlock className="h-4 w-4" />}
                </button>
                <SettingRow label="Height (px)">
                  <input
                    type="number"
                    min={1}
                    max={10000}
                    value={height}
                    onChange={(e) => handleHeightChange(Number(e.target.value))}
                    className="h-10 w-full rounded-xl border border-[#252B34] bg-[#151920] px-3 font-[var(--font-mono)] text-sm text-[#F4F6F8] focus:border-[#4C8DFF] focus:outline-none"
                  />
                </SettingRow>
              </div>

              <SettingRow label="Quick scale">
                <div className="grid grid-cols-4 gap-2">
                  {[0.25, 0.5, 0.75, 1].map((s) => (
                    <button
                      key={s}
                      type="button"
                      onClick={() => applyScale(s)}
                      className="rounded-lg border border-[#252B34] bg-[#151920] py-1.5 font-[var(--font-mono)] text-xs text-[#C8D0DB] hover:border-[#343D4B] hover:text-[#F4F6F8] cursor-pointer"
                    >
                      {s * 100}%
                    </button>
                  ))}
                </div>
              </SettingRow>

              <SettingRow label="Presets">
                <div className="flex flex-wrap gap-1.5">
                  {PRESETS.map((p) => (
                    <button
                      key={p.label}
                      type="button"
                      onClick={() => {
                        setLockAspect(false);
                        setWidth(p.w);
                        setHeight(p.h);
                      }}
                      className="rounded-lg border border-[#252B34] bg-[#151920] px-2.5 py-1 text-[11px] text-[#969DA8] hover:border-[#343D4B] hover:text-[#F4F6F8] cursor-pointer"
                    >
                      {p.label} ({p.w}×{p.h})
                    </button>
                  ))}
                </div>
              </SettingRow>

              <SettingRow label="Output format">
                <FormatSelector<ImageFormat>
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: 'webp', label: 'WebP' },
                    { value: 'png', label: 'PNG' },
                    { value: 'jpeg', label: 'JPG' },
                  ]}
                />
              </SettingRow>

              {format !== 'png' && (
                <SettingRow label="Quality" valueLabel={`${quality}%`}>
                  <input
                    type="range"
                    min={20}
                    max={100}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="void-slider"
                  />
                </SettingRow>
              )}
            </SettingsPanel>
          </div>
        </div>
      )}

      {result && file && (
        <ResultPanel
          title="Resize complete"
          fileName={result.fileName}
          outputSize={result.blob.size}
          originalSize={file.size}
          mimeType={result.blob.type}
          extraMeta={[{ label: 'New Size', value: `${result.width}×${result.height}` }]}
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
