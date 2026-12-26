import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertTriangle, ArrowRight, Download, ExternalLink, Link2 } from 'lucide-react';
import { ToolWorkspace } from '@/components/ui/ToolWorkspace';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { Button } from '@/components/ui/Button';
import { checkUrlSafety, extractFilenameFromUrl, type RestrictedPlatformMatch } from '@/lib/urlCheck';
import { triggerBlobDownload } from '@/lib/files';
import { useSeo } from '@/lib/seo';

export function VideoDownloaderPage() {
  useSeo({
    title: 'Video Downloader',
    description: 'Download permitted direct video URLs transparently with honest platform restriction notices.',
    canonicalPath: '/video/downloader',
  });

  const [urlInput, setUrlInput] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [restricted, setRestricted] = useState<RestrictedPlatformMatch | null>(null);
  const [loading, setLoading] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const [result, setResult] = useState<{ blob: Blob; url: string; fileName: string } | null>(null);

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
        throw new Error(`Remote server returned HTTP ${response.status} (${response.statusText || 'Error'}).`);
      }

      const contentType = response.headers.get('content-type') || '';
      if (contentType && !contentType.startsWith('video/') && !contentType.includes('octet-stream')) {
        throw new Error(
          `This URL returned "${contentType}" rather than a direct video file. VOID cannot extract streams from HTML webpages.`,
        );
      }

      const blob = await response.blob();
      if (blob.size === 0) throw new Error('The remote server returned an empty file.');

      if (result?.url) URL.revokeObjectURL(result.url);
      const ext = contentType.includes('webm') ? 'webm' : contentType.includes('quicktime') ? 'mov' : 'mp4';
      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: extractFilenameFromUrl(parsed, ext),
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Download cancelled.');
      } else if (err instanceof TypeError) {
        setError(
          'This video host blocked direct browser access via CORS headers. If you are permitted to download it, open the direct file URL in a new tab and save it from your browser, then process it locally with VOID tools.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Unable to download this video URL.');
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
      category="video"
      title="Video Downloader"
      description="Download publicly accessible direct video files you own or have permission to save. Restricted platforms are handled transparently."
      badge="Authorized Direct URLs"
      privacyNote="Downloads occur directly between your browser and the source host."
      error={error}
    >
      {!result && (
        <form
          onSubmit={handleFetch}
          className="rounded-2xl border border-[#252B34] bg-[#101216] p-6 sm:p-8 space-y-5"
        >
          <div>
            <label htmlFor="vid-url" className="block text-sm font-medium text-[#F4F6F8]">
              Direct video file URL
            </label>
            <p className="mt-1 text-xs text-[#969DA8]">
              Paste a direct URL to a permitted video file (such as .mp4 or .webm). VOID does not bypass DRM or platform download locks.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Link2 className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 h-4 w-4 text-[#626B78]" />
              <input
                id="vid-url"
                type="url"
                value={urlInput}
                onChange={(e) => {
                  setUrlInput(e.target.value);
                  setError(null);
                  setRestricted(null);
                }}
                placeholder="https://example.com/media/clip.mp4"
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
              Fetch video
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
          stage="Downloading direct video from source..."
          fileName={urlInput}
          onCancel={() => abortRef.current?.abort()}
        />
      )}

      {restricted && (
        <div className="rounded-2xl border border-[#3B301E] bg-[#17130C] p-6">
          <div className="flex items-start gap-3">
            <AlertTriangle className="h-5 w-5 text-[#FCD34D] shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-medium text-[#F4F6F8]">
                {restricted.name} links cannot be downloaded directly
              </h3>
              <p className="mt-1.5 text-sm leading-relaxed text-[#C8D0DB]">
                {restricted.reason}
              </p>
              <Link
                to={restricted.route}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-medium text-[#4C8DFF] hover:text-[#6BA2FF]"
              >
                Explore supported {restricted.name} workflows
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </div>
      )}

      {result && (
        <ResultPanel
          title="Video ready"
          fileName={result.fileName}
          outputSize={result.blob.size}
          mimeType={result.blob.type || 'video/mp4'}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={handleReset}
          preview={
            <video src={result.url} controls playsInline className="max-h-[360px] w-full rounded-lg bg-black object-contain" />
          }
        />
      )}
    </ToolWorkspace>
  );
}
