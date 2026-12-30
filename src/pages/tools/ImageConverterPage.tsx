import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatBytes, formatRatio } from '@/lib/format';
import {
  IMAGE_EXT,
  loadImageDimensions,
  renderImageTransform,
  supportsImageEncoding,
  type ImageFormat,
} from '@/lib/imageEngine';
import { useSeo } from '@/lib/seo';

function detectImageFormat(file: File): ImageFormat | null {
  const mime = file.type.toLowerCase();
  const ext = file.name.toLowerCase().split('.').pop() ?? '';
  if (mime === 'image/png' || ext === 'png') return 'png';
  if (mime === 'image/jpeg' || mime === 'image/jpg' || ext === 'jpg' || ext === 'jpeg') return 'jpeg';
  if (mime === 'image/webp' || ext === 'webp') return 'webp';
  if (mime === 'image/avif' || ext === 'avif') return 'avif';
  return null;
}

export function ImageConverterPage({
  embedded = false,
  defaultFormat = 'webp',
  excludeFormat,
  seoTitle = 'Конвертер изображений онлайн — PNG, JPG, WebP, AVIF',
  seoDescription = 'Конвертируйте изображения между PNG, JPG, WebP и AVIF локально внутри браузера без отправки файлов на сервер.',
  canonicalPath = '/images/converter',
}: {
  embedded?: boolean;
  defaultFormat?: ImageFormat;
  excludeFormat?: ImageFormat;
  seoTitle?: string;
  seoDescription?: string;
  canonicalPath?: string;
} = {}) {
  useSeo({
    title: seoTitle,
    description: seoDescription,
    canonicalPath,
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null);
  const [format, setFormat] = useState<ImageFormat>(defaultFormat);
  const [quality, setQuality] = useState(86);
  const [bgColor, setBgColor] = useState('#FFFFFF');
  const [avifSupported, setAvifSupported] = useState(true);
  const [webpSupported, setWebpSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    fileName: string;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    void supportsImageEncoding('avif').then(setAvifSupported);
    void supportsImageEncoding('webp').then(setWebpSupported);
  }, []);

  useEffect(() => {
    return () => {
      if (previewUrl) URL.revokeObjectURL(previewUrl);
      if (result?.url) URL.revokeObjectURL(result.url);
    };
  }, [previewUrl, result?.url]);

  const handleSelect = async (selected: File) => {
    setError(null);
    if (!selected.type.startsWith('image/')) {
      setError('Please select a valid image file (PNG, JPG, WebP, AVIF, GIF, BMP, or SVG).');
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
      setDims({ width: info.width, height: info.height });
      const detected = excludeFormat ?? detectImageFormat(selected);
      if (detected && format === detected) {
        const next: ImageFormat | undefined = (['jpeg', 'png', 'webp', 'avif'] as ImageFormat[]).find(
          (f) => f !== detected && (f !== 'webp' || webpSupported) && (f !== 'avif' || avifSupported),
        );
        if (next) setFormat(next);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to read image file.');
    }
  };

  const handleConvert = async () => {
    if (!file) return;
    setError(null);
    setProcessing(true);
    setProgress(25);
    try {
      const out = await renderImageTransform(file, {
        format,
        quality: quality / 100,
        background: format === 'jpeg' ? bgColor : undefined,
      });
      setProgress(100);
      if (result?.url) URL.revokeObjectURL(result.url);
      const url = URL.createObjectURL(out.blob);
      const ext = out.mimeType.includes('avif')
        ? 'avif'
        : out.mimeType.includes('webp')
          ? 'webp'
          : out.mimeType.includes('jpeg')
            ? 'jpg'
            : 'png';
      setResult({
        blob: out.blob,
        url,
        fileName: replaceExtension(file.name, ext, '-void'),
        width: out.width,
        height: out.height,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Conversion failed.');
    } finally {
      setProcessing(false);
    }
  };

  const handleReset = () => {
    if (previewUrl) URL.revokeObjectURL(previewUrl);
    if (result?.url) URL.revokeObjectURL(result.url);
    setFile(null);
    setPreviewUrl(null);
    setDims(null);
    setResult(null);
    setError(null);
    setProgress(0);
  };

  const activeExcludedFormat = excludeFormat ?? (file ? detectImageFormat(file) : null);
  const allFormatOptions: Array<{ value: ImageFormat; label: string; note: string }> = [
    { value: 'png', label: 'PNG', note: 'Lossless' },
    { value: 'jpeg', label: 'JPG', note: 'Photo' },
    { value: 'webp', label: 'WebP', note: webpSupported ? 'Modern' : 'N/A' },
    { value: 'avif', label: 'AVIF', note: avifSupported ? 'Next-gen' : 'Unsupported' },
  ];
  const visibleFormatOptions = activeExcludedFormat
    ? allFormatOptions.filter((opt) => opt.value !== activeExcludedFormat)
    : allFormatOptions;

  return (
    <ToolWorkspace
      category="images"
      title="Конвертер изображений"
      description="Конвертируйте изображения между PNG, JPG, WebP и AVIF прямо в браузере."
      badge="Локально · Canvas API"
      error={error}
      embedded={embedded}
    >
      {!file && (
        <UploadZone
          accept="image/*"
          onFileSelect={handleSelect}
          title="Перетащите изображение сюда"
          subtitle="или выберите файл с устройства"
          formatsLabel="PNG, JPG, WebP, AVIF, GIF, BMP, SVG"
          maxSizeBytes={FILE_LIMITS.IMAGE_MAX}
        />
      )}

      {file && previewUrl && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#252B34] bg-[#0C0E12] p-4 flex items-center justify-center min-h-[280px]">
              <img
                src={previewUrl}
                alt={file.name}
                className="max-h-[380px] w-auto rounded-lg object-contain"
              />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#1E242E] bg-[#101216] px-4 py-3 text-xs">
              <span className="truncate font-[var(--font-mono)] text-[#F4F6F8] max-w-[260px]">
                {file.name}
              </span>
              <div className="flex flex-wrap items-center gap-4 text-[#969DA8] font-[var(--font-mono)]">
                <span>{formatBytes(file.size)}</span>
                {dims && (
                  <>
                    <span>{dims.width}×{dims.height}</span>
                    <span>{formatRatio(dims.width, dims.height)}</span>
                  </>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="font-sans text-[#969DA8] hover:text-[#F4F6F8] cursor-pointer"
                >
                  Change file
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 space-y-4">
            <SettingsPanel
              title="Conversion settings"
              subtitle="Choose an output format and quality level."
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleConvert}
                  iconLeft={<RefreshCw className="h-4 w-4" />}
                >
                  Convert to {IMAGE_EXT[format].toUpperCase()}
                </Button>
              }
            >
              <SettingRow label="Output format">
                <FormatSelector<ImageFormat>
                  value={format}
                  onChange={setFormat}
                  disabledValues={[
                    ...(!webpSupported ? (['webp'] as ImageFormat[]) : []),
                    ...(!avifSupported ? (['avif'] as ImageFormat[]) : []),
                  ]}
                  options={visibleFormatOptions}
                />
              </SettingRow>

              {!avifSupported && (
                <p className="rounded-xl border border-[#252B34] bg-[#141820] px-3 py-2 text-[11px] text-[#969DA8]">
                  AVIF encoding is not supported by this browser version. Use WebP or JPG for compact output.
                </p>
              )}

              {format !== 'png' && (
                <SettingRow label="Encoding quality" valueLabel={`${quality}%`}>
                  <input
                    type="range"
                    min={10}
                    max={100}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="void-slider"
                  />
                </SettingRow>
              )}

              {format === 'jpeg' && (
                <SettingRow
                  label="Transparency background"
                  hint="JPG does not support alpha transparency."
                >
                  <div className="flex items-center gap-2">
                    {['#08090B', '#FFFFFF', '#1E242E'].map((hex) => (
                      <button
                        key={hex}
                        type="button"
                        onClick={() => setBgColor(hex)}
                        className={`h-8 w-8 rounded-lg border transition-all cursor-pointer ${
                          bgColor === hex ? 'border-[#4C8DFF] scale-105' : 'border-[#252B34]'
                        }`}
                        style={{ backgroundColor: hex }}
                        aria-label={`Set background color ${hex}`}
                      />
                    ))}
                    <input
                      type="color"
                      value={bgColor}
                      onChange={(e) => setBgColor(e.target.value)}
                      className="h-8 w-10 rounded-lg border border-[#252B34] bg-[#151920] cursor-pointer"
                      aria-label="Custom background color"
                    />
                  </div>
                </SettingRow>
              )}
            </SettingsPanel>

            {processing && (
              <ProgressIndicator
                progress={progress}
                stage="Encoding image locally..."
                fileName={file.name}
              />
            )}
          </div>
        </div>
      )}

      {result && file && (
        <ResultPanel
          title="Conversion complete"
          fileName={result.fileName}
          outputSize={result.blob.size}
          originalSize={file.size}
          mimeType={result.blob.type}
          extraMeta={[{ label: 'Dimensions', value: `${result.width}×${result.height}` }]}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={handleReset}
          preview={
            <img
              src={result.url}
              alt={result.fileName}
              className="max-h-[360px] w-auto rounded-lg object-contain"
            />
          }
        />
      )}
    </ToolWorkspace>
  );
}
