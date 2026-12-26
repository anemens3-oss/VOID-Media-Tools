import { extractFilenameFromUrl } from '@/lib/urlCheck';
import type {
  AdapterCapabilities,
  AnalysisResult,
  MediaFormatOption,
  MediaKind,
  ProbeDetails,
  ProviderAdapter,
  SourceDetection,
} from '../types';

const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'm4v', 'mkv', 'ogv']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'opus']);
const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'svg', 'bmp']);

export function detectExtensionAndKind(pathname: string): { ext: string | null; kind: MediaKind } {
  const clean = pathname.split('/').pop() ?? '';
  const match = /\.([a-zA-Z0-9]{2,5})$/.exec(clean);
  if (!match) return { ext: null, kind: 'unknown' };
  const ext = match[1].toLowerCase();
  if (VIDEO_EXTS.has(ext)) return { ext, kind: 'video' };
  if (AUDIO_EXTS.has(ext)) return { ext, kind: 'audio' };
  if (IMAGE_EXTS.has(ext)) return { ext, kind: 'image' };
  return { ext, kind: 'unknown' };
}

function parseContentDispositionFilename(header: string | null): string | null {
  if (!header) return null;
  const utf8Match = /filename\*=UTF-8''([^;]+)/i.exec(header);
  if (utf8Match?.[1]) {
    try {
      return decodeURIComponent(utf8Match[1].replace(/["']/g, '').trim());
    } catch {
      return utf8Match[1].trim();
    }
  }
  const simpleMatch = /filename="?([^";]+)"?/i.exec(header);
  return simpleMatch?.[1]?.trim() ?? null;
}

function kindFromMime(mime: string, fallback: MediaKind): MediaKind {
  if (mime.startsWith('video/')) return 'video';
  if (mime.startsWith('audio/')) return 'audio';
  if (mime.startsWith('image/')) return 'image';
  return fallback;
}

function extFromMime(mime: string, fallbackExt: string | null): string {
  if (fallbackExt) return fallbackExt;
  if (mime.includes('webm')) return 'webm';
  if (mime.includes('mp4')) return 'mp4';
  if (mime.includes('quicktime')) return 'mov';
  if (mime.includes('mpeg')) return 'mp3';
  if (mime.includes('wav')) return 'wav';
  if (mime.includes('ogg')) return 'ogg';
  if (mime.includes('webp')) return 'webp';
  if (mime.includes('avif')) return 'avif';
  if (mime.includes('png')) return 'png';
  if (mime.includes('gif')) return 'gif';
  if (mime.includes('svg')) return 'svg';
  if (mime.includes('jpeg')) return 'jpg';
  return 'bin';
}

export async function probeDirectUrl(
  url: URL,
  signal?: AbortSignal,
): Promise<{
  probe: ProbeDetails;
  contentDisposition: string | null;
  ok: boolean;
}> {
  const tryRequest = async (method: 'HEAD' | 'GET') => {
    const res = await fetch(url.toString(), {
      method,
      signal,
      redirect: 'follow',
      headers: method === 'GET' ? { Range: 'bytes=0-1' } : undefined,
    });
    return res;
  };

  try {
    let res = await tryRequest('HEAD');
    // Some servers return 405 Method Not Allowed or 501 for HEAD — retry with ranged GET
    if (res.status === 405 || res.status === 501 || res.status === 403) {
      try {
        res = await tryRequest('GET');
      } catch {
        // keep original HEAD status
      }
    }

    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    const contentRange = res.headers.get('content-range');
    let contentLength = Number(res.headers.get('content-length') || 0);
    if (contentRange) {
      const totalMatch = /\/(\d+)$/.exec(contentRange);
      if (totalMatch) contentLength = Number(totalMatch[1]);
    }
    const acceptRanges = (res.headers.get('accept-ranges') || '').toLowerCase() === 'bytes';

    return {
      ok: res.ok,
      contentDisposition: res.headers.get('content-disposition'),
      probe: {
        httpStatus: res.status,
        finalUrl: res.url || url.toString(),
        contentType: contentType || undefined,
        contentLength: contentLength > 0 ? contentLength : undefined,
        acceptRanges,
        corsBlocked: false,
      },
    };
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      throw err;
    }
    return {
      ok: false,
      contentDisposition: null,
      probe: {
        corsBlocked: true,
        probeError: err instanceof Error ? err.message : 'CORS or network restriction prevented probing.',
      },
    };
  }
}

export function buildDirectFormatOption(
  url: URL,
  detection: SourceDetection,
  probe: ProbeDetails,
  contentDisposition: string | null,
): MediaFormatOption {
  const mime = probe.contentType || '';
  const kind = kindFromMime(mime, detection.mediaKind);
  const ext = extFromMime(mime, detection.extension);
  const rawName = parseContentDispositionFilename(contentDisposition);
  const fileName = rawName || extractFilenameFromUrl(url, ext);
  const container = ext.toUpperCase();

  return {
    id: `direct-original-${ext}`,
    label: `Original ${container}`,
    qualityLabel: 'Original · No re-encoding',
    container,
    mimeType: mime || `${kind === 'unknown' ? 'application' : kind}/${ext === 'jpg' ? 'jpeg' : ext}`,
    estimatedSizeBytes: probe.contentLength,
    hasAudio: kind === 'audio' || kind === 'video',
    hasVideo: kind === 'video',
    requiresMuxing: false,
    isOriginal: true,
    url: probe.finalUrl || url.toString(),
    fileName,
  };
}

async function tryBackendAnalyze(
  url: URL,
  signal?: AbortSignal,
): Promise<{
  status: 'ready' | 'not-media' | 'error';
  contentType?: string;
  contentLength?: number;
  finalUrl?: string;
  httpStatus?: number;
  format?: MediaFormatOption;
} | null> {
  try {
    const res = await fetch(`/api/analyze?url=${encodeURIComponent(url.toString())}`, {
      method: 'GET',
      signal,
    });
    const ct = (res.headers.get('content-type') || '').toLowerCase();
    // Ignore Vite SPA fallback HTML or missing route
    if (!ct.includes('application/json')) return null;
    const data = (await res.json()) as {
      status?: string;
      contentType?: string;
      contentLength?: number;
      finalUrl?: string;
      httpStatus?: number;
      formats?: MediaFormatOption[];
    };
    if (data.status === 'ready' && data.formats && data.formats.length > 0) {
      return {
        status: 'ready',
        contentType: data.contentType,
        contentLength: data.contentLength,
        finalUrl: data.finalUrl,
        httpStatus: data.httpStatus,
        format: data.formats[0],
      };
    }
    if (data.status === 'not-media') {
      return {
        status: 'not-media',
        contentType: data.contentType,
        httpStatus: data.httpStatus,
      };
    }
    return null;
  } catch {
    return null;
  }
}

export const DirectMediaAdapter: ProviderAdapter = {
  id: 'direct',
  name: 'Direct Media URL',

  matches(url: URL): boolean {
    const { kind } = detectExtensionAndKind(url.pathname);
    return kind !== 'unknown';
  },

  detect(url: URL): SourceDetection {
    const { ext, kind } = detectExtensionAndKind(url.pathname);
    return {
      valid: true,
      url,
      providerId: 'direct',
      sourceName: 'Direct Media URL',
      subtype: kind !== 'unknown' ? `Direct ${kind}` : 'Direct resource',
      domain: url.hostname.toLowerCase(),
      mediaKind: kind,
      extension: ext,
    };
  },

  getCapabilities(): AdapterCapabilities {
    return {
      directDownload: true,
      supportsQualitySelection: false,
      supportsOriginalPreservation: true,
      requiresOfficialExport: false,
      neverCollectsCookies: true,
      note: 'Downloads the exact original file without re-encoding, subject to remote CORS headers.',
    };
  },

  async analyze(detection: SourceDetection, signal?: AbortSignal): Promise<AnalysisResult> {
    const url = detection.url!;
    const capabilities = this.getCapabilities(detection);
    const { probe, ok, contentDisposition } = await probeDirectUrl(url, signal);

    if (probe.corsBlocked) {
      // Attempt SSRF-hardened Cloudflare Pages backend (/api/analyze + /api/stream) when deployed
      const backend = await tryBackendAnalyze(url, signal);
      if (backend?.status === 'ready' && backend.format) {
        const kind = kindFromMime(backend.contentType || '', detection.mediaKind);
        return {
          detection: { ...detection, mediaKind: kind },
          capabilities,
          status: 'ready',
          title: backend.format.fileName,
          summary: `Verified direct ${kind} file on ${detection.domain}. Original file is streamed via /api/stream with zero re-encoding.`,
          formats: [backend.format],
          nextSteps: ['Click "Download" to stream the untouched original file.'],
          probe: {
            httpStatus: backend.httpStatus,
            finalUrl: backend.finalUrl,
            contentType: backend.contentType,
            contentLength: backend.contentLength,
            corsBlocked: false,
          },
          analyzedAt: Date.now(),
        };
      }

      if (backend?.status === 'not-media') {
        return {
          detection,
          capabilities: { ...capabilities, directDownload: false },
          status: 'not-media',
          title: detection.domain,
          summary: `URL returned "${backend.contentType || 'non-media'}" instead of a downloadable video, audio, or image file.`,
          formats: [],
          nextSteps: ['Provide a direct link pointing to the actual media file.'],
          probe: {
            httpStatus: backend.httpStatus,
            contentType: backend.contentType,
            corsBlocked: false,
          },
          analyzedAt: Date.now(),
        };
      }

      // Honest direct-open fallback when running without backend functions
      const fallbackFormat = buildDirectFormatOption(url, detection, probe, null);
      return {
        detection,
        capabilities,
        status: 'cors-blocked',
        title: fallbackFormat.fileName,
        summary:
          'The remote server blocked browser metadata inspection via CORS headers. Open the direct link in a new tab to save it at original quality.',
        formats: [fallbackFormat],
        nextSteps: [
          'Click "Open original file" to download natively through your browser without CORS limits.',
          'Once saved, drop the file into any VOID converter, compressor, or trimmer.',
        ],
        probe,
        analyzedAt: Date.now(),
      };
    }

    if (!ok) {
      const code = probe.httpStatus ?? 0;
      const reason =
        code === 401 || code === 403
          ? `Access denied (HTTP ${code}). The file may require authentication or an expired signed link.`
          : code === 404 || code === 410
            ? `File not found or expired (HTTP ${code}).`
            : `Remote server responded with HTTP ${code || 'error'}.`;

      return {
        detection,
        capabilities: { ...capabilities, directDownload: false },
        status: 'error',
        title: extractFilenameFromUrl(url, detection.extension || 'file'),
        summary: reason,
        formats: [],
        nextSteps: [
          'Verify the URL is publicly accessible and has not expired.',
          'Check whether you have permission to access this resource.',
        ],
        probe,
        analyzedAt: Date.now(),
      };
    }

    if (probe.contentType?.includes('text/html')) {
      return {
        detection,
        capabilities: { ...capabilities, directDownload: false },
        status: 'not-media',
        title: detection.domain,
        summary:
          'This URL returned an HTML webpage (text/html) instead of a downloadable media file. Direct extraction from arbitrary HTML pages is not supported.',
        formats: [],
        nextSteps: [
          'Provide a direct link pointing to the actual media file (.mp4, .webm, .mp3, .jpg, .png, .webp).',
          'Or save the permitted file from your browser and import it locally.',
        ],
        probe,
        analyzedAt: Date.now(),
      };
    }

    const originalFormat = buildDirectFormatOption(url, detection, probe, contentDisposition);
    const kind = kindFromMime(probe.contentType || '', detection.mediaKind);

    return {
      detection: { ...detection, mediaKind: kind },
      capabilities,
      status: 'ready',
      title: originalFormat.fileName,
      summary: `Verified direct ${kind} file on ${detection.domain}. Original file is preserved with zero re-encoding.`,
      formats: [originalFormat],
      nextSteps: [
        'Click "Download original" to save the untouched source file.',
      ],
      probe,
      previewUrl: kind === 'image' || kind === 'video' ? originalFormat.url : undefined,
      analyzedAt: Date.now(),
    };
  },
};
