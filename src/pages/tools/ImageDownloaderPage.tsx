import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Download, ExternalLink, Link2 } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { Button } from '@/components/ui/Button';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { checkUrlSafety, extractFilenameFromUrl, type RestrictedPlatformMatch } from '@/lib/urlCheck';
import { triggerBlobDownload } from '@/lib/files';
import { loadImageDimensions } from '@/lib/imageEngine';
import { useSeo } from '@/lib/seo';

export function ImageDownloaderPage() {
  useSeo({
    title: 'Image Downloader',
    description: 'Download permitted direct image URLs with dimension preview and transparent CORS error reporting.',
    canonicalPath: '/images/downloader',
  });

  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [restricted, setRestricted] = useState<RestrictedPlatformMatch | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    fileName: string;
    width?: number;
    height?: number;
    sourceUrl: string;
  } | null>(null);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
      abortRef.current?.abort();
    };
  }, [result?.url]);

  const handleFetch = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setRestricted(null);

    const check = checkUrlSafety(urlInput);
    if (!check.valid) {
      if (check.restricted) {
        setRestricted(check.restricted);
      } else {
        setError(check.error ?? 'Invalid URL.');
      }
      return;
    }

    const parsed = check.url!;
    setLoading(true);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(parsed.toString(), { signal: controller.signal });
      if (!response.ok) {
        throw new Error(`Remote server responded with HTTP ${response.status} (${response.statusText || 'Error'}).`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType && !contentType.startsWith('image/') && !contentType.includes('octet-stream')) {
        throw new Error(
          `This URL returned "${contentType}" instead of an image file. Make sure it points directly to a permitted image resource.`,
        );
      }

      const blob = await response.blob();
      if (blob.size === 0) {
        throw new Error('The remote server returned an empty file.');
      }

      let dims: { width?: number; height?: number } = {};
      try {
        const loaded = await loadImageDimensions(blob);
        dims = { width: loaded.width, height: loaded.height };
        URL.revokeObjectURL(loaded.url);
      } catch {
        // Keep blob downloadable even if browser cannot decode exotic image formats
      }

      if (result?.url) URL.revokeObjectURL(result.url);
      const ext = contentType.includes('webp')
        ? 'webp'
        : contentType.includes('png')
          ? 'png'
          : contentType.includes('svg')
            ? 'svg'
            : 'jpg';
      const fileName = extractFilenameFromUrl(parsed, ext);

      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName,
        sourceUrl: parsed.toString(),
        ...dims,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Download cancelled.');
      } else if (err instanceof TypeError) {
        setError(
          'The browser blocked reading this URL directly due to CORS security headers on the remote host. Open the URL directly in a new tab to save it if permitted, or upload the saved file into VOID Image Tools.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Unable to fetch this image URL.');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleReset = () => {
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);
    setError(null);
    setRestricted(null);
  };

  return (
    <ToolWorkspace
      category="images"
      title="Image Downloader"
      description="Fetch publicly accessible, permitted direct image URLs straight into your browser."
      badge="Permitted Direct URLs"
      privacyNote="Requests are sent directly from your browser. VOID never proxies or stores remote URLs."
      error={error}
    >
      {!result && (
        <form
          onSubmit={handleFetch}
          className="rounded-2xl border border-[#252B34] bg-[#101216] p-6 sm:p-8 space-y-5"
        >
          <div>
            <label htmlFor="img-url" className="block text-sm font-medium text-[#F4F6F8]">
              Direct image URL
            </label>
            <p className="mt-1 text-xs text-[#969DA8]">
              Only use URLs you own or have explicit permission to download (e.g. ending in .png, .jpg, .webp, .svg).
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#626B78]" />
              <input
                id="img-url"
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setError(null);
                  setRestricted(null);
                }}
                placeholder="https://example.com/path/image.webp"
                className="h-12 w-full rounded-xl border border-[#252B34] bg-[#151920] pl-11 pr-4 text-sm text-[#F4F6F8] placeholder-[#626B78] focus:border-[#4C8DFF] focus:outline-none"
                required
              />
            </div>
            <Button
              type="submit"
              variant="primary"
              size="lg"
              loading={loading}
              className="h-12 px-6 shrink-0"
              iconLeft={<Download className="h-4 w-4" />}
            >
              Fetch image
            </Button>
          </div>

          {error && urlInput.startsWith('http') && !restricted && (
            <a
              href={urlInput}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 text-xs text-[#4C8DFF] hover:underline"
            >
              Open direct URL in new tab
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </form>
      )}

      {loading && (
        <ProgressIndicator
          progress={50}
          indeterminate
          stage="Fetching direct image from source..."
          fileName={urlInput}
          onCancel={() => abortRef.current?.abort()}
        />
      )}

      {restricted && (
        <div className="rounded-2xl border border-[#3B301E] bg-[#17130C] p-6 space-y-3">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#FCD34D] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-[#F4F6F8]">
                {restricted.name} direct URL extraction is not supported
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#C8D0DB]">
                {restricted.reason}
              </p>
              <Link
                to={restricted.route}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#4C8DFF] hover:text-[#6BA2FF]"
              >
                View supported {restricted.name} workflows
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {result && (
        <ResultPanel
          title="Image fetched"
          fileName={result.fileName}
          outputSize={result.blob.size}
          mimeType={result.blob.type || 'image/*'}
          extraMeta={
            result.width && result.height
              ? [{ label: 'Dimensions', value: `${result.width}×${result.height}` }]
              : undefined
          }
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
