import { useEffect, useRef, useState } from 'react';
import JSZip from 'jszip';
import { Archive, CheckCircle2, Download, Layers, Loader2, Trash2, Upload } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { SettingsPanel, SettingRow, FormatSelector } from '@/components/ui/SettingsPanel';
import { Button } from '@/components/ui/Button';
import { replaceExtension, triggerBlobDownload } from '@/lib/files';
import { formatBytes, formatPercentDelta } from '@/lib/format';
import { renderImageTransform, supportsImageEncoding, type ImageFormat } from '@/lib/imageEngine';
import { useSeo } from '@/lib/seo';

interface BatchItem {
  id: string;
  file: File;
  status: 'pending' | 'processing' | 'done' | 'error';
  outBlob?: Blob;
  outName?: string;
  outWidth?: number;
  outHeight?: number;
  error?: string;
}

export function BatchImagePage() {
  useSeo({
    title: 'Batch Image Processor',
    description: 'Convert, compress, and resize multiple images locally in your browser and download all as a single ZIP archive.',
    canonicalPath: '/images/batch',
  });

  const inputRef = useRef<HTMLInputElement>(null);
  const [items, setItems] = useState<BatchItem[]>([]);
  const [format, setFormat] = useState<ImageFormat>('webp');
  const [quality, setQuality] = useState(82);
  const [maxWidth, setMaxWidth] = useState(0);
  const [avifSupported, setAvifSupported] = useState(true);
  const [running, setRunning] = useState(false);
  const [zipping, setZipping] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    void supportsImageEncoding('avif').then(setAvifSupported);
  }, []);

  const addFiles = (fileList: FileList | null) => {
    if (!fileList) return;
    setError(null);
    const valid = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (valid.length === 0) {
      setError('No supported image files found in your selection.');
      return;
    }
    const next: BatchItem[] = valid.slice(0, 50).map((file) => ({
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      file,
      status: 'pending',
    }));
    setItems((prev) => [...prev, ...next]);
  };

  const handleProcessAll = async () => {
    if (items.length === 0) return;
    setRunning(true);
    setError(null);
    const ext = format === 'jpeg' ? 'jpg' : format;

    for (const item of items) {
      setItems((prev) =>
        prev.map((x) => (x.id === item.id ? { ...x, status: 'processing', error: undefined } : x)),
      );
      try {
        let width: number | undefined;
        let height: number | undefined;
        if (maxWidth > 0) {
          const bmp = await createImageBitmap(item.file);
          if (bmp.width > maxWidth) {
            width = maxWidth;
            height = Math.round((bmp.height * maxWidth) / bmp.width);
          }
          bmp.close();
        }
        const out = await renderImageTransform(item.file, {
          format,
          quality: quality / 100,
          width,
          height,
          background: format === 'jpeg' ? '#08090B' : undefined,
        });
        setItems((prev) =>
          prev.map((x) =>
            x.id === item.id
              ? {
                  ...x,
                  status: 'done',
                  outBlob: out.blob,
                  outName: replaceExtension(item.file.name, ext, '-void'),
                  outWidth: out.width,
                  outHeight: out.height,
                }
              : x,
          ),
        );
      } catch (err) {
        setItems((prev) =>
          prev.map((x) =>
            x.id === item.id
              ? {
                  ...x,
                  status: 'error',
                  error: err instanceof Error ? err.message : 'Failed',
                }
              : x,
          ),
        );
      }
      // Yield to keep UI responsive during large batches
      await new Promise((r) => setTimeout(r, 0));
    }

    setRunning(false);
  };

  const handleDownloadZip = async () => {
    const completed = items.filter((i) => i.status === 'done' && i.outBlob && i.outName);
    if (completed.length === 0) return;
    setZipping(true);
    try {
      const zip = new JSZip();
      for (const item of completed) {
        zip.file(item.outName!, item.outBlob!);
      }
      const zipBlob = await zip.generateAsync({ type: 'blob' });
      triggerBlobDownload(zipBlob, `void-images-${completed.length}.zip`);
    } catch {
      setError('Failed to build ZIP archive.');
    } finally {
      setZipping(false);
    }
  };

  const doneItems = items.filter((i) => i.status === 'done' && i.outBlob);
  const totalOrig = doneItems.reduce((acc, i) => acc + i.file.size, 0);
  const totalOut = doneItems.reduce((acc, i) => acc + (i.outBlob?.size ?? 0), 0);
  const delta = totalOrig > 0 ? formatPercentDelta(totalOrig, totalOut) : null;

  return (
    <ToolWorkspace
      category="images"
      title="Batch Image Processor"
      description="Convert, compress, and resize multiple images at once locally, then download everything as a single ZIP archive."
      badge="Instant Local · JSZip + Canvas"
      error={error}
    >
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-4">
          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={(e) => {
              e.preventDefault();
              addFiles(e.dataTransfer.files);
            }}
            onClick={() => inputRef.current?.click()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                inputRef.current?.click();
              }
            }}
            className="flex flex-col items-center justify-center rounded-xl border border-dashed border-[#262C36] bg-[#0F1115] px-6 py-10 text-center hover:border-[#3A4352] transition-colors cursor-pointer"
          >
            <input
              ref={inputRef}
              type="file"
              accept="image/*"
              multiple
              className="hidden"
              onChange={(e) => {
                addFiles(e.target.files);
                e.target.value = '';
              }}
            />
            <Upload className="h-6 w-6 text-[#9098A6]" />
            <p className="mt-3 text-sm font-medium text-[#F2F4F7]">
              Drop multiple images here or click to add
            </p>
            <p className="mt-1 text-xs text-[#5F6775]">
              PNG, JPG, WebP, AVIF, GIF, BMP · Up to 50 files per batch
            </p>
          </div>

          {items.length > 0 && (
            <div className="rounded-xl border border-[#222730] bg-[#0F1115] overflow-hidden">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#1A1E26] px-4 py-2.5 text-xs">
                <span className="font-[var(--font-mono)] text-[#C8D0DB]">
                  {items.length} queued · {doneItems.length} completed
                  {delta ? ` · ${delta.label}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => setItems([])}
                  disabled={running}
                  className="inline-flex items-center gap-1 text-[#9098A6] hover:text-[#F2F4F7] cursor-pointer disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Clear all
                </button>
              </div>
              <ul className="divide-y divide-[#1A1E26] max-h-[420px] overflow-y-auto">
                {items.map((item) => (
                  <li key={item.id} className="flex items-center justify-between gap-3 px-4 py-2.5 text-xs">
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-[var(--font-mono)] text-[#F2F4F7]">
                        {item.outName ?? item.file.name}
                      </p>
                      <p className="text-[11px] text-[#5F6775] font-[var(--font-mono)]">
                        {formatBytes(item.file.size)}
                        {item.outBlob ? ` → ${formatBytes(item.outBlob.size)}` : ''}
                        {item.outWidth && item.outHeight ? ` · ${item.outWidth}×${item.outHeight}` : ''}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {item.status === 'processing' && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#4C8DFF]" />}
                      {item.status === 'done' && item.outBlob && (
                        <>
                          <CheckCircle2 className="h-3.5 w-3.5 text-[#6EE7B7]" />
                          <button
                            type="button"
                            onClick={() => triggerBlobDownload(item.outBlob!, item.outName!)}
                            className="inline-flex items-center gap-1 rounded border border-[#262C36] bg-[#14171D] px-2 py-1 text-[11px] text-[#C8D0DB] hover:text-[#F2F4F7] cursor-pointer"
                          >
                            <Download className="h-3 w-3" />
                          </button>
                        </>
                      )}
                      {item.status === 'error' && (
                        <span className="text-[#F87171]">Error</span>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </div>

        <div className="lg:col-span-4">
          <SettingsPanel
            title="Batch settings"
            footer={
              <div className="space-y-2">
                <Button
                  variant="primary"
                  size="lg"
                  className="w-full"
                  disabled={items.length === 0 || running}
                  loading={running}
                  onClick={handleProcessAll}
                  iconLeft={<Layers className="h-4 w-4" />}
                >
                  Process {items.length || ''} {items.length === 1 ? 'image' : 'images'}
                </Button>
                {doneItems.length > 0 && (
                  <Button
                    variant="secondary"
                    size="md"
                    className="w-full"
                    loading={zipping}
                    onClick={handleDownloadZip}
                    iconLeft={<Archive className="h-4 w-4 text-[#4C8DFF]" />}
                  >
                    Download all as ZIP ({doneItems.length})
                  </Button>
                )}
              </div>
            }
          >
            <SettingRow label="Output format">
              <FormatSelector<ImageFormat>
                value={format}
                onChange={setFormat}
                disabledValues={avifSupported ? [] : ['avif']}
                options={[
                  { value: 'webp', label: 'WebP' },
                  { value: 'jpeg', label: 'JPG' },
                  { value: 'png', label: 'PNG' },
                  { value: 'avif', label: 'AVIF', note: avifSupported ? '' : 'N/A' },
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

            <SettingRow label="Max width" valueLabel={maxWidth === 0 ? 'Original' : `${maxWidth}px`}>
              <div className="grid grid-cols-4 gap-1.5">
                {[
                  { label: 'Orig', val: 0 },
                  { label: '1920', val: 1920 },
                  { label: '1280', val: 1280 },
                  { label: '800', val: 800 },
                ].map((opt) => (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() => setMaxWidth(opt.val)}
                    className={`rounded-lg border py-1.5 font-[var(--font-mono)] text-xs cursor-pointer ${
                      maxWidth === opt.val
                        ? 'border-[#4C8DFF] bg-[#4C8DFF]/10 text-[#F2F4F7]'
                        : 'border-[#222730] bg-[#14171D] text-[#9098A6]'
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
    </ToolWorkspace>
  );
}
