import { useEffect, useState } from 'react';
import { RotateCcw, ShieldCheck } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { formatBytes, formatRatio } from '@/lib/format';
import { loadImageDimensions, renderImageTransform } from '@/lib/imageEngine';
import { useSeo } from '@/lib/seo';

interface ImageMetaInfo {
  file: File;
  url: string;
  width: number;
  height: number;
  hasExif: boolean;
  exifMarkers: string[];
  colorDepthHint: string;
}

async function detectImageMetadata(file: File): Promise<{ hasExif: boolean; markers: string[]; colorHint: string }> {
  const slice = file.slice(0, Math.min(file.size, 65536));
  const buf = await slice.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const text = new TextDecoder('iso-8859-1').decode(bytes);
  const markers: string[] = [];
  let hasExif = false;
  let colorHint = 'Standard sRGB / Browser default';

  if (text.includes('Exif\0\0')) {
    hasExif = true;
    markers.push('EXIF block detected');
  }
  if (text.includes('http://ns.adobe.com/xap/')) {
    hasExif = true;
    markers.push('XMP metadata block');
  }
  if (text.includes('ICC_PROFILE')) {
    markers.push('ICC color profile');
    colorHint = 'Embedded ICC profile';
  }
  if (text.includes('GPS')) {
    markers.push('Possible GPS marker');
  }
  if (file.type === 'image/png' && bytes.length > 26) {
    const colorType = bytes[25];
    if (colorType === 6) colorHint = 'RGBA (Truecolor + Alpha)';
    else if (colorType === 2) colorHint = 'RGB (Truecolor)';
    else if (colorType === 3) colorHint = 'Indexed palette';
    else if (colorType === 4) colorHint = 'Grayscale + Alpha';
    else if (colorType === 0) colorHint = 'Grayscale';
  }

  return { hasExif, markers, colorHint };
}

export function ImageMetadataPage() {
  useSeo({
    title: 'Image Metadata & Stripper',
    description: 'Inspect dimensions, MIME type, color profile, EXIF/XMP/GPS markers, and export a privacy-safe stripped image locally.',
    canonicalPath: '/images/metadata',
  });

  const [info, setInfo] = useState<ImageMetaInfo | null>(null);
  const [stripping, setStripping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      if (info?.url) URL.revokeObjectURL(info.url);
    };
  }, [info?.url]);

  const handleSelect = async (file: File) => {
    setError(null);
    if (!file.type.startsWith('image/')) {
      setError('Please select a valid image file.');
      return;
    }
    const sizeErr = validateFileSize(file, FILE_LIMITS.IMAGE_MAX);
    if (sizeErr) {
      setError(sizeErr);
      return;
    }
    try {
      const [dims, meta] = await Promise.all([
        loadImageDimensions(file),
        detectImageMetadata(file),
      ]);
      if (info?.url) URL.revokeObjectURL(info.url);
      setInfo({
        file,
        url: dims.url,
        width: dims.width,
        height: dims.height,
        hasExif: meta.hasExif,
        exifMarkers: meta.markers,
        colorDepthHint: meta.colorHint,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to inspect image.');
    }
  };

  const handleStripAndExport = async () => {
    if (!info) return;
    setStripping(true);
    try {
      const fmt = info.file.type === 'image/jpeg' ? 'jpeg' : info.file.type === 'image/webp' ? 'webp' : 'png';
      const ext = fmt === 'jpeg' ? 'jpg' : fmt;
      const out = await renderImageTransform(info.file, {
        format: fmt,
        quality: 0.94,
        background: fmt === 'jpeg' ? '#08090B' : undefined,
      });
      triggerBlobDownload(out.blob, replaceExtension(info.file.name, ext, '-clean'));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to strip metadata.');
    } finally {
      setStripping(false);
    }
  };

  return (
    <ToolWorkspace
      category="images"
      title="Image Metadata & EXIF"
      description="Inspect image dimensions, color info, EXIF/XMP markers, and export a privacy-safe copy with metadata stripped."
      badge="Instant Local · Canvas Stripper"
      error={error}
    >
      {!info && (
        <UploadZone
          accept="image/*"
          onFileSelect={handleSelect}
          title="Drop an image to inspect metadata"
          formatsLabel="PNG, JPG, WebP, AVIF, GIF"
          maxSizeBytes={FILE_LIMITS.IMAGE_MAX}
        />
      )}

      {info && (
        <div className="rounded-xl border border-[#222730] bg-[#0F1115] overflow-hidden animate-void-fade-up">
          <div className="grid grid-cols-1 lg:grid-cols-12">
            <div className="lg:col-span-5 flex items-center justify-center bg-[#090A0C] p-5 border-b lg:border-b-0 lg:border-r border-[#1A1E26]">
              <img src={info.url} alt={info.file.name} className="max-h-[300px] rounded-lg object-contain" />
            </div>
            <div className="lg:col-span-7 p-5 space-y-5">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <h2 className="truncate text-base font-medium text-[#F2F4F7]">{info.file.name}</h2>
                  <p className="mt-0.5 text-xs text-[#9098A6]">{info.colorDepthHint}</p>
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    URL.revokeObjectURL(info.url);
                    setInfo(null);
                  }}
                  iconLeft={<RotateCcw className="h-3.5 w-3.5" />}
                >
                  Inspect another
                </Button>
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                {[
                  { label: 'Dimensions', value: `${info.width} × ${info.height}` },
                  { label: 'Aspect Ratio', value: formatRatio(info.width, info.height) },
                  { label: 'File Size', value: formatBytes(info.file.size) },
                  { label: 'MIME Type', value: info.file.type || 'Unknown' },
                  { label: 'EXIF / XMP', value: info.hasExif ? 'Detected' : 'None detected' },
                  { label: 'Modified', value: new Date(info.file.lastModified).toISOString().slice(0, 10) },
                ].map((row) => (
                  <div key={row.label} className="rounded-lg border border-[#1A1E26] bg-[#0B0D10] p-3">
                    <p className="text-[10px] uppercase tracking-wider text-[#5F6775]">{row.label}</p>
                    <p className="mt-1 truncate font-[var(--font-mono)] text-xs text-[#F2F4F7]">{row.value}</p>
                  </div>
                ))}
              </div>

              <div className="space-y-2">
                <p className="text-[10px] uppercase tracking-wider text-[#5F6775]">Detected markers</p>
                {info.exifMarkers.length > 0 ? (
                  <div className="flex flex-wrap gap-2">
                    {info.exifMarkers.map((m) => (
                      <span
                        key={m}
                        className="rounded-md border border-[#3B301E] bg-[#1A150D] px-2.5 py-1 font-[var(--font-mono)] text-[11px] text-[#FCD34D]"
                      >
                        {m}
                      </span>
                    ))}
                  </div>
                ) : (
                  <p className="text-xs text-[#9098A6]">No EXIF, XMP, or ICC metadata blocks detected in the first 64 KB.</p>
                )}
              </div>

              <div className="pt-1">
                <Button
                  variant="primary"
                  size="md"
                  loading={stripping}
                  onClick={handleStripAndExport}
                  iconLeft={<ShieldCheck className="h-4 w-4" />}
                >
                  Export privacy-safe copy (metadata removed)
                </Button>
              </div>
            </div>
          </div>
        </div>
      )}
    </ToolWorkspace>
  );
}
