import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Download,
  ExternalLink,
  Info,
  Link2,
  Search,
  Upload,
} from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { ProgressIndicator } from '@/components/ui/ProgressIndicator';
import { ResultPanel } from '@/components/ui/ResultPanel';
import { analyzeMediaUrl, type UrlAnalysis } from '@/lib/urlAnalyzer';
import { extractFilenameFromUrl } from '@/lib/urlCheck';
import { triggerBlobDownload } from '@/lib/files';
import { useSeo } from '@/lib/seo';
import { useI18n } from '@/i18n/I18nContext';

export function ImportMediaPage() {
  const { t } = useI18n();
  useSeo({
    title: 'Import media',
    description: 'Paste a video, audio, or image URL to analyze source support, or choose a file from your device.',
    canonicalPath: '/import',
  });

  const navigate = useNavigate();
  const [urlInput, setUrlInput] = useState('');
  const [analysis, setAnalysis] = useState<UrlAnalysis | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [indeterminate, setIndeterminate] = useState(false);
  const abortRef = useRef<AbortController | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [result, setResult] = useState<{
    blob: Blob;
    url: string;
    fileName: string;
    kind: 'video' | 'audio' | 'image' | 'unknown';
  } | null>(null);

  useEffect(() => {
    return () => {
      if (result?.url) URL.revokeObjectURL(result.url);
      abortRef.current?.abort();
    };
  }, [result?.url]);

  const handleAnalyze = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (result?.url) URL.revokeObjectURL(result.url);
    setResult(null);

    const out = analyzeMediaUrl(urlInput);
    if (!out.valid) {
      setAnalysis(null);
      setError(out.error ?? 'Invalid URL.');
      return;
    }
    setAnalysis(out);
  };

  const handleDirectDownload = async () => {
    if (!analysis?.url) return;
    setError(null);
    setDownloading(true);
    setProgress(0);
    setIndeterminate(false);
    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(analysis.url.toString(), { signal: controller.signal });
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(`Access denied (HTTP ${response.status}). This resource may require login or an expiring signed token.`);
        }
        if (response.status === 404 || response.status === 410) {
          throw new Error(`File not found or link expired (HTTP ${response.status}).`);
        }
        throw new Error(`Remote server responded with HTTP ${response.status}.`);
      }

      const contentType = (response.headers.get('content-type') || '').toLowerCase();
      if (contentType.includes('text/html')) {
        throw new Error('This URL returned an HTML webpage instead of a direct media file.');
      }

      const totalHeader = response.headers.get('content-length');
      const totalBytes = totalHeader ? Number(totalHeader) : 0;
      const MAX_BYTES = 250 * 1024 * 1024;
      if (totalBytes > MAX_BYTES) {
        throw new Error('File exceeds the 250 MB safe browser download limit. Open the URL directly in a new tab to save it.');
      }

      let blob: Blob;
      if (response.body && totalBytes > 0) {
        const reader = response.body.getReader();
        const chunks: BlobPart[] = [];
        let received = 0;
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (value) {
            chunks.push(new Uint8Array(value));
            received += value.length;
            setProgress(Math.min(99, Math.round((received / totalBytes) * 100)));
          }
        }
        blob = new Blob(chunks, { type: contentType.split(';')[0] || 'application/octet-stream' });
      } else {
        setIndeterminate(true);
        blob = await response.blob();
      }

      if (blob.size === 0) throw new Error('The server returned an empty file (0 bytes).');
      setProgress(100);

      const kind: 'video' | 'audio' | 'image' | 'unknown' = contentType.startsWith('video/')
        ? 'video'
        : contentType.startsWith('audio/')
          ? 'audio'
          : contentType.startsWith('image/')
            ? 'image'
            : analysis.mediaKind;

      const ext =
        analysis.extension ||
        (contentType.includes('webm')
          ? 'webm'
          : contentType.includes('mp4')
            ? 'mp4'
            : contentType.includes('mpeg')
              ? 'mp3'
              : contentType.includes('wav')
                ? 'wav'
                : contentType.includes('webp')
                  ? 'webp'
                  : contentType.includes('png')
                    ? 'png'
                    : 'bin');

      if (result?.url) URL.revokeObjectURL(result.url);
      setResult({
        blob,
        url: URL.createObjectURL(blob),
        fileName: extractFilenameFromUrl(analysis.url, ext),
        kind,
      });
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') {
        setError('Download cancelled.');
      } else if (err instanceof TypeError) {
        setError(
          'The remote server blocked direct browser download via CORS security headers. If you are permitted to save this file, open the URL in a new tab and save it from your browser.',
        );
      } else {
        setError(err instanceof Error ? err.message : 'Unable to download this URL.');
      }
    } finally {
      setDownloading(false);
    }
  };

  const handleLocalPick = (file: File) => {
    if (file.type.startsWith('video/')) navigate('/video/converter');
    else if (file.type.startsWith('audio/')) navigate('/audio/converter');
    else if (file.type.startsWith('image/')) navigate('/images/converter');
  };

  return (
    <div className="mx-auto max-w-[820px] px-4 sm:px-6 py-10 sm:py-14 space-y-6">
      <header className="space-y-1.5">
        <h1 className="text-2xl sm:text-[32px] font-semibold tracking-[-0.028em] text-[#F2F4F7]">
          {t.importPage.title}
        </h1>
        <p className="text-sm text-[#9098A6]">{t.importPage.subtitle}</p>
      </header>

      {/* URL Input Card */}
      <form
        onSubmit={handleAnalyze}
        className="rounded-xl border border-[#222730] bg-[#0F1115] p-4 sm:p-5 space-y-4"
      >
        <div className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1">
            <Link2 className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#5F6775]" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => {
                setUrlInput(e.target.value);
                setError(null);
              }}
              placeholder={t.importPage.placeholder}
              className="h-10 w-full rounded-lg border border-[#262C36] bg-[#14171D] pl-10 pr-3 text-sm text-[#F2F4F7] placeholder-[#5F6775] focus:border-[#4C8DFF] focus:outline-none"
            />
          </div>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            className="shrink-0"
            iconLeft={<Search className="h-4 w-4" />}
          >
            {t.importPage.analyzeBtn}
          </Button>
        </div>

        <p className="text-[11.5px] text-[#5F6775]">{t.importPage.hint}</p>
      </form>

      {error && (
        <div
          role="alert"
          className="flex flex-col gap-2 rounded-xl border border-[#3E1D22] bg-[#180E10] px-4 py-3 text-[13px] text-[#FCA5A5]"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#F87171]" />
            <p className="leading-relaxed">{error}</p>
          </div>
          {analysis?.url && error.includes('CORS') && (
            <a
              href={analysis.url.toString()}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#4C8DFF] hover:underline"
            >
              Open direct URL in new tab
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      )}

      {/* Analysis Result */}
      {analysis && !result && (
        <section className="rounded-xl border border-[#222730] bg-[#0F1115] overflow-hidden animate-void-fade-up">
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#1A1E26] px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              {analysis.status === 'direct-ready' ? (
                <CheckCircle2 className="h-4 w-4 text-[#6EE7B7]" />
              ) : (
                <Info className="h-4 w-4 text-[#4C8DFF]" />
              )}
              <span className="text-sm font-medium text-[#F2F4F7]">
                {analysis.sourceName}
              </span>
              {analysis.domain && analysis.domain !== analysis.sourceName && (
                <span className="font-[var(--font-mono)] text-xs text-[#5F6775]">
                  {analysis.domain}
                </span>
              )}
            </div>
            <span
              className={`rounded-md border px-2 py-0.5 font-[var(--font-mono)] text-[10.5px] ${
                analysis.status === 'direct-ready'
                  ? 'border-[#1E3A2A] bg-[#0E1B13] text-[#6EE7B7]'
                  : 'border-[#252B36] bg-[#14171D] text-[#C8D0DB]'
              }`}
            >
              {analysis.status === 'direct-ready'
                ? 'Direct download supported'
                : analysis.status === 'restricted-platform'
                  ? 'Official export required'
                  : 'Not a direct media link'}
            </span>
          </div>

          <div className="p-4 sm:p-5 space-y-4">
            <p className="text-sm leading-relaxed text-[#C8D0DB]">{analysis.summary}</p>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 rounded-lg border border-[#1A1E26] bg-[#0B0D10] p-3 text-xs">
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#5F6775]">Media type</span>
                <span className="font-[var(--font-mono)] text-[#F2F4F7] capitalize">{analysis.mediaKind}</span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#5F6775]">Extension</span>
                <span className="font-[var(--font-mono)] text-[#F2F4F7]">
                  {analysis.extension ? `.${analysis.extension.toUpperCase()}` : '—'}
                </span>
              </div>
              <div>
                <span className="block text-[10px] uppercase tracking-wider text-[#5F6775]">Direct fetch</span>
                <span className="font-[var(--font-mono)] text-[#F2F4F7]">
                  {analysis.directDownloadable ? 'Available' : 'Not supported'}
                </span>
              </div>
            </div>

            <div>
              <p className="text-xs font-medium text-[#F2F4F7]">What you can do next</p>
              <ul className="mt-2 space-y-1.5 text-xs text-[#9098A6]">
                {analysis.nextSteps.map((step) => (
                  <li key={step} className="flex items-start gap-2">
                    <span className="mt-1.5 h-1 w-1 rounded-full bg-[#4C8DFF] shrink-0" />
                    <span className="leading-relaxed">{step}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 pt-2">
              {analysis.status === 'direct-ready' && (
                <Button
                  variant="primary"
                  size="md"
                  loading={downloading}
                  onClick={handleDirectDownload}
                  iconLeft={<Download className="h-4 w-4" />}
                >
                  Download file
                </Button>
              )}

              {analysis.status === 'webpage-not-media' && (
                <Button
                  variant="secondary"
                  size="md"
                  loading={downloading}
                  onClick={handleDirectDownload}
                >
                  Try fetch anyway
                </Button>
              )}

              {analysis.platformRoute && (
                <Link
                  to={analysis.platformRoute}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#262C36] bg-[#14171D] px-3.5 text-[13px] font-medium text-[#F2F4F7] hover:border-[#3A4352] transition-colors"
                >
                  {analysis.officialExportHint || `View ${analysis.sourceName} guide`}
                  <ArrowRight className="h-3.5 w-3.5 text-[#4C8DFF]" />
                </Link>
              )}
            </div>
          </div>
        </section>
      )}

      {downloading && (
        <ProgressIndicator
          progress={progress}
          indeterminate={indeterminate}
          stage="Downloading directly from source host..."
          fileName={analysis?.url?.toString()}
          onCancel={() => abortRef.current?.abort()}
        />
      )}

      {result && (
        <ResultPanel
          title="File ready"
          fileName={result.fileName}
          outputSize={result.blob.size}
          mimeType={result.blob.type}
          onDownload={() => triggerBlobDownload(result.blob, result.fileName)}
          onReset={() => {
            if (result.url) URL.revokeObjectURL(result.url);
            setResult(null);
            setAnalysis(null);
            setUrlInput('');
          }}
          preview={
            result.kind === 'image' ? (
              <img src={result.url} alt={result.fileName} className="max-h-[340px] rounded-lg object-contain" />
            ) : result.kind === 'video' ? (
              <video src={result.url} controls playsInline className="max-h-[340px] w-full rounded-lg bg-black object-contain" />
            ) : result.kind === 'audio' ? (
              <audio src={result.url} controls className="w-full max-w-md" />
            ) : undefined
          }
        />
      )}

      {/* Local file fallback */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 rounded-xl border border-dashed border-[#262C36] bg-[#0B0D10] p-4">
        <div className="flex items-center gap-3">
          <Upload className="h-4 w-4 text-[#9098A6] shrink-0" />
          <p className="text-xs text-[#9098A6]">{t.importPage.localHint}</p>
        </div>
        <input
          ref={fileInputRef}
          type="file"
          accept="video/*,audio/*,image/*"
          className="hidden"
          onChange={(e) => {
            const f = e.target.files?.[0];
            if (f) handleLocalPick(f);
            e.target.value = '';
          }}
        />
        <Button variant="secondary" size="sm" onClick={() => fileInputRef.current?.click()}>
          {t.importPage.selectLocal}
        </Button>
      </div>
    </div>
  );
}
