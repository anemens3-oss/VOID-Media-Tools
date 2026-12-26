import { useEffect, useRef, useState } from 'react';
import { Crop, FlipHorizontal, FlipVertical, RotateCw } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { UploadZone } from '@/components/ui/UploadZone';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { FILE_LIMITS, replaceExtension, triggerBlobDownload, validateFileSize } from '@/lib/files';
import { loadImageDimensions, renderImageTransform, type ImageFormat } from '@/lib/imageEngine';
import { useSeo } from '@/lib/seo';

interface CropRect {
  x: number; // normalized 0..1
  y: number;
  w: number;
  h: number;
}

const RATIOS: Array<{ label: string; value: number | null }> = [
  { label: 'Free', value: null },
  { label: '1:1', value: 1 },
  { label: '16:9', value: 16 / 9 },
  { label: '9:16', value: 9 / 16 },
  { label: '4:5', value: 4 / 5 },
  { label: '2:3', value: 2 / 3 },
];

export function ImageCropperPage() {
  useSeo({
    title: 'Image Cropper',
    description: 'Crop, rotate, and flip images with aspect ratio presets directly inside your browser.',
    canonicalPath: '/images/cropper',
  });

  const [file, setFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [origDims, setOrigDims] = useState<{ width: number; height: number } | null>(null);
  const [crop, setCrop] = useState<CropRect>({ x: 0.1, y: 0.1, w: 0.8, h: 0.8 });
  const [aspect, setAspect] = useState<number | null>(null);
  const [rotate, setRotate] = useState(0);
  const [flipH, setFlipH] = useState(false);
  const [flipV, setFlipV] = useState(false);
  const [format, setFormat] = useState<ImageFormat>('png');
  const [error, setError] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [result, setResult] = useState<{ blob: Blob; url: string; fileName: string; width: number; height: number } | null>(null);

  const stageRef = useRef<HTMLDivElement>(null);
  const dragState = useRef<{
    mode: 'move' | 'se';
    startX: number;
    startY: number;
    orig: CropRect;
  } | null>(null);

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
      setCrop({ x: 0.08, y: 0.08, w: 0.84, h: 0.84 });
      setRotate(0);
      setFlipH(false);
      setFlipV(false);
      setAspect(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to open image.');
    }
  };

  const applyAspectPreset = (ratio: number | null) => {
    setAspect(ratio);
    if (!ratio || !origDims) return;
    const imgRatio = origDims.width / origDims.height;
    let w = 0.8;
    let h = (w * imgRatio) / ratio;
    if (h > 0.9) {
      h = 0.9;
      w = (h * ratio) / imgRatio;
    }
    setCrop({
      x: Math.max(0, (1 - w) / 2),
      y: Math.max(0, (1 - h) / 2),
      w: Math.min(1, w),
      h: Math.min(1, h),
    });
  };

  const startDrag = (mode: 'move' | 'se', e: React.PointerEvent) => {
    e.stopPropagation();
    e.currentTarget.setPointerCapture(e.pointerId);
    dragState.current = {
      mode,
      startX: e.clientX,
      startY: e.clientY,
      orig: { ...crop },
    };
  };

  const onPointerMove = (e: React.PointerEvent) => {
    if (!dragState.current || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const dx = (e.clientX - dragState.current.startX) / rect.width;
    const dy = (e.clientY - dragState.current.startY) / rect.height;
    const o = dragState.current.orig;

    if (dragState.current.mode === 'move') {
      const nx = Math.max(0, Math.min(1 - o.w, o.x + dx));
      const ny = Math.max(0, Math.min(1 - o.h, o.y + dy));
      setCrop({ ...o, x: nx, y: ny });
    } else {
      let nw = Math.max(0.1, Math.min(1 - o.x, o.w + dx));
      let nh = Math.max(0.1, Math.min(1 - o.y, o.h + dy));
      if (aspect && origDims) {
        const imgRatio = origDims.width / origDims.height;
        nh = (nw * imgRatio) / aspect;
        if (o.y + nh > 1) {
          nh = 1 - o.y;
          nw = (nh * aspect) / imgRatio;
        }
      }
      setCrop({ x: o.x, y: o.y, w: Math.max(0.08, nw), h: Math.max(0.08, nh) });
    }
  };

  const endDrag = () => {
    dragState.current = null;
  };

  const handleCrop = async () => {
    if (!file || !origDims) return;
    setError(null);
    setProcessing(true);
    try {
      const pxCrop = {
        x: Math.round(crop.x * origDims.width),
        y: Math.round(crop.y * origDims.height),
        width: Math.round(crop.w * origDims.width),
        height: Math.round(crop.h * origDims.height),
      };
      const out = await renderImageTransform(file, {
        format,
        quality: 0.92,
        crop: pxCrop,
        rotateDeg: rotate,
        flipH,
        flipV,
        background: format === 'jpeg' ? '#08090B' : undefined,
      });
      if (result?.url) URL.revokeObjectURL(result.url);
      const url = URL.createObjectURL(out.blob);
      const ext = format === 'jpeg' ? 'jpg' : format;
      setResult({
        blob: out.blob,
        url,
        fileName: replaceExtension(file.name, ext, '-cropped'),
        width: out.width,
        height: out.height,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Crop failed.');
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

  const cropPxW = origDims ? Math.round(crop.w * origDims.width) : 0;
  const cropPxH = origDims ? Math.round(crop.h * origDims.height) : 0;

  return (
    <ToolWorkspace
      category="images"
      title="Image Cropper"
      description="Drag and resize the precision crop frame, rotate 90°, flip, and export cleanly locally."
      badge="Instant Local · Canvas API"
      error={error}
    >
      {!file && (
        <UploadZone
          accept="image/*"
          onFileSelect={handleSelect}
          title="Drop an image to crop"
          formatsLabel="PNG, JPG, WebP"
          maxSizeBytes={FILE_LIMITS.IMAGE_MAX}
        />
      )}

      {file && previewUrl && origDims && !result && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="lg:col-span-8 space-y-3">
            <div className="rounded-2xl border border-[#252B34] bg-[#0B0D10] p-4 flex items-center justify-center overflow-hidden">
              <div
                ref={stageRef}
                onPointerMove={onPointerMove}
                onPointerUp={endDrag}
                onPointerCancel={endDrag}
                className="relative inline-block select-none touch-none max-w-full"
              >
                <img
                  src={previewUrl}
                  alt={file.name}
                  draggable={false}
                  className="block max-h-[460px] w-auto max-w-full rounded-md"
                  style={{
                    transform: `rotate(${rotate}deg) scaleX(${flipH ? -1 : 1}) scaleY(${flipV ? -1 : 1})`,
                  }}
                />

                {/* Dimmed outside masks */}
                <div
                  className="pointer-events-none absolute inset-0 bg-[#08090B]/55"
                  style={{
                    clipPath: `polygon(0 0, 100% 0, 100% 100%, 0 100%, 0 0, ${crop.x * 100}% ${crop.y * 100}%, ${crop.x * 100}% ${(crop.y + crop.h) * 100}%, ${(crop.x + crop.w) * 100}% ${(crop.y + crop.h) * 100}%, ${(crop.x + crop.w) * 100}% ${crop.y * 100}%, ${crop.x * 100}% ${crop.y * 100}%)`,
                  }}
                />

                {/* Interactive crop frame */}
                <div
                  onPointerDown={(e) => startDrag('move', e)}
                  className="absolute border border-[#4C8DFF] shadow-[0_0_0_1px_rgba(255,255,255,0.2)_inset] cursor-move"
                  style={{
                    left: `${crop.x * 100}%`,
                    top: `${crop.y * 100}%`,
                    width: `${crop.w * 100}%`,
                    height: `${crop.h * 100}%`,
                  }}
                >
                  {/* Rule of thirds hairlines */}
                  <div className="pointer-events-none absolute inset-x-0 top-1/3 h-px bg-white/25" />
                  <div className="pointer-events-none absolute inset-x-0 top-2/3 h-px bg-white/25" />
                  <div className="pointer-events-none absolute inset-y-0 left-1/3 w-px bg-white/25" />
                  <div className="pointer-events-none absolute inset-y-0 left-2/3 w-px bg-white/25" />

                  {/* Bottom-right resize handle */}
                  <div
                    onPointerDown={(e) => startDrag('se', e)}
                    aria-label="Resize crop area"
                    className="absolute -bottom-2 -right-2 h-5 w-5 rounded-full border-2 border-[#08090B] bg-[#4C8DFF] shadow-md cursor-nwse-resize"
                  />
                </div>
              </div>
            </div>
            <div className="flex items-center justify-between text-xs text-[#969DA8] font-[var(--font-mono)] px-1">
              <span>Selection: {cropPxW} × {cropPxH} px</span>
              <button type="button" onClick={handleReset} className="font-sans hover:text-[#F4F6F8] cursor-pointer">
                Change file
              </button>
            </div>
          </div>

          <div className="lg:col-span-4">
            <SettingsPanel
              title="Crop & orientation"
              footer={
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  loading={processing}
                  onClick={handleCrop}
                  iconLeft={<Crop className="h-4 w-4" />}
                >
                  Export cropped image
                </Button>
              }
            >
              <SettingRow label="Aspect ratio">
                <div className="grid grid-cols-3 gap-2">
                  {RATIOS.map((r) => (
                    <button
                      key={r.label}
                      type="button"
                      onClick={() => applyAspectPreset(r.value)}
                      className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs transition-colors cursor-pointer ${
                        aspect === r.value
                          ? 'border-[#4C8DFF]/70 bg-[#4C8DFF]/10 text-[#F4F6F8]'
                          : 'border-[#252B34] bg-[#151920] text-[#969DA8] hover:text-[#F4F6F8]'
                      }`}
                    >
                      {r.label}
                    </button>
                  ))}
                </div>
              </SettingRow>

              <SettingRow label="Transform">
                <div className="grid grid-cols-3 gap-2">
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setRotate((r) => (r + 90) % 360)}
                    iconLeft={<RotateCw className="h-3.5 w-3.5" />}
                  >
                    {rotate}°
                  </Button>
                  <Button
                    variant={flipH ? 'accent' : 'secondary'}
                    size="sm"
                    onClick={() => setFlipH((v) => !v)}
                    iconLeft={<FlipHorizontal className="h-3.5 w-3.5" />}
                  >
                    Flip H
                  </Button>
                  <Button
                    variant={flipV ? 'accent' : 'secondary'}
                    size="sm"
                    onClick={() => setFlipV((v) => !v)}
                    iconLeft={<FlipVertical className="h-3.5 w-3.5" />}
                  >
                    Flip V
                  </Button>
                </div>
              </SettingRow>

              <SettingRow label="Output format">
                <FormatSelector<ImageFormat>
                  value={format}
                  onChange={setFormat}
                  options={[
                    { value: 'png', label: 'PNG' },
                    { value: 'jpeg', label: 'JPG' },
                    { value: 'webp', label: 'WebP' },
                  ]}
                />
              </SettingRow>
            </SettingsPanel>
          </div>
        </div>
      )}

      {result && file && (
        <ResultPanel
          title="Crop complete"
          fileName={result.fileName}
          outputSize={result.blob.size}
          originalSize={file.size}
          mimeType={result.blob.type}
          extraMeta={[{ label: 'Output Size', value: `${result.width}×${result.height}` }]}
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
