import { useEffect, useState } from 'react';
import { Minimize2 } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatBytes } from '@/lib/format';
import {
  loadImageDimensions,
  renderImageTransform,
  supportsImageEncoding,
  type ImageFormat,
} from '@/lib/imageEngine';
import { useSeo } from '@/lib/seo';

export function ImageCompressorPage() {
  useSeo({
    title: 'Image Compressor',
    description: 'Compress JPG, WebP, AVIF, and PNG images locally with real byte savings and live comparison.',
    canonicalPath: '/images/compressor',
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [dims, setDims] = useState<{ width: number; height: number } | null>(null);
  const [format, setFormat] = useState<ImageFormat>('webp');
  const [quality, setQuality] = useState(72);
  const [maxWidth, setMaxWidth] = useState<number>(0); // 0 = original
  const [avifSupported, setAvifSupported] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    fileName: string;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    void supportsImageEncoding('avif').then(setAvifSupported);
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
      setDims({ width: info.width, height: info.height });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open image.');
    }
  };

  const handleCompress = async () => {
    if (!file || !dims) return;
    setError(null);
    setProcessing(true);
    try {
      let targetW = dims.width;
      let targetH = dims.height;
      if (maxWidth > 0 && dims.width > maxWidth) {
        targetW = maxWidth;
        targetH = Math.round((dims.height * maxWidth) / dims.width);
      }

      const out = await renderImageTransform(file, {
        format,
        quality: quality / 100,
        width: targetW,
        height: targetH,
        background: format === 'jpeg' ? '#08090B' : undefined,
      });

      if (result?.url) URL.revokeObjectURL(result.url);
      const url = URL.createObjectURL(out.blob);
      const ext = format === 'jpeg' ? 'jpg' : format;
      setResult({
        blob: out.blob,
        url,
        fileName: replaceExtension(file.name, ext, '-compressed'),
        width: out.width,
        height: out.height,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Compression failed.');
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
  };

  return (
    <ToolWorkspace
      category="images"
      title="Image Compressor"
      description="Optimize images for the web with real before/after comparison and exact file-size reduction."
      badge="Instant Local · Canvas API"
      error={error}
    >
      {!file && (
        <UploadZone
          accept="image/*"
          onFileSelect={handleSelect}
          title="Drop an image to compress"
          formatsLabel="PNG, JPG, WebP, AVIF"
          maxSizeBytes={FILE_LIMITS.IMAGE_MAX}
        />
      )}

      {file && previewUrl && dims && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-7 space-y-4">
            <div className="rounded-2xl border border-[#252B34] bg-[#0C0E12] p-4 flex items-center justify-center min-h-[280px]">
              <img src={previewUrl} alt={file.name} className="max-h-[380px] rounded-lg object-contain" />
            </div>
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#1E242E] bg-[#101216] px-4 py-3 text-xs font-[var(--font-mono)] text-[#969DA8]">
              <span className="truncate text-[#F4F6F8] max-w-[240px]">{file.name}</span>
              <div className="flex items-center gap-4">
                <span>{formatBytes(file.size)}</span>
                <span>{dims.width}×{dims.height}</span>
                <button type="button" onClick={handleReset} className="font-sans hover:text-[#F4F6F8] cursor-pointer">
                  Change
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5">
            <SettingsPanel
              title="Compression settings"
              subtitle="Lower quality yields smaller file sizes."
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleCompress}
                  iconLeft={<Minimize2 className="h-4 w-4" />}
                >
                  Compress image
                </Button>
              }
            >
              <SettingRow label="Output format">
                <FormatSelector<ImageFormat>
                  value={format}
                  onChange={setFormat}
                  disabledValues={avifSupported ? [] : ['avif']}
                  options={[
                    { value: 'webp', label: 'WebP', note: 'Best balance' },
                    { value: 'jpeg', label: 'JPG', note: 'Universal' },
                    { value: 'avif', label: 'AVIF', note: avifSupported ? 'Smallest' : 'N/A' },
                    { value: 'png', label: 'PNG', note: 'Lossless' },
                  ]}
                />
              </SettingRow>

              {format !== 'png' && (
                <SettingRow label="Quality" valueLabel={`${quality}%`}>
                  <input
                    type="range"
                    min={15}
                    max={98}
                    value={quality}
                    onChange={(e) => setQuality(Number(e.target.value))}
                    className="void-slider"
                  />
                  <div className="flex justify-between text-[10px] text-[#626B78]">
                    <span>Smallest</span>
                    <span>Balanced</span>
                    <span>Sharpest</span>
                  </div>
                </SettingRow>
              )}

              <SettingRow
                label="Maximum width"
                valueLabel={maxWidth === 0 ? 'Original' : `${maxWidth}px`}
              >
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Original', val: 0 },
                    { label: '1920', val: 1920 },
                    { label: '1280', val: 1280 },
                    { label: '800', val: 800 },
                  ].map((opt) => (
                    <button
                      key={opt.val}
                      type="button"
                      onClick={() => setMaxWidth(opt.val)}
                      className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs transition-colors cursor-pointer ${
                        maxWidth === opt.val
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8] hover:text-[#F4F6F8]'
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

      {result && file && previewUrl && (
        <ResultPanel
          title="Compression complete"
          fileName={result.fileName}
          outputSize={result.blob.size}
          originalSize={file.size}
          mimeType={result.blob.type}
          extraMeta={[{ label: 'Dimensions', value: `${result.width}×${result.height}` }]}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={handleReset}
          preview={
            <div className="grid w-full grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2 text-center">
                <span className="inline-block rounded-md border border-[#252B34] bg-[#151920] px-2 py-0.5 font-[var(--font-mono)] text-[10px] text-[#969DA8]">
                  ORIGINAL · {formatBytes(file.size)}
                </span>
                <img src={previewUrl} alt="Original" className="mx-auto max-h-[260px] rounded-lg object-contain" />
              </div>
              <div className="space-y-2 text-center">
                <span className="inline-block rounded-md border border-[#253B5E] bg-[#132033] px-2 py-0.5 font-[var(--font-mono)] text-[10px] text-[#4C8DFF]">
                  COMPRESSED · {formatBytes(result.blob.size)}
                </span>
                <img src={result.url} alt="Compressed" className="mx-auto max-h-[260px] rounded-lg object-contain" />
              </div>
            </div>
          }
        />
      )}
    </ToolWorkspace>
  );
}
