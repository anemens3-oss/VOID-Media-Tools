import { DirectMediaAdapter, detectExtensionAndKind } from './adapters/directMediaAdapter';
import {
  FacebookAdapter,
  InstagramAdapter,
  PinterestAdapter,
  YouTubeAdapter,
  YouTubeMusicAdapter,
} from './adapters/platformAdapters';
import type {
  AdapterCapabilities,
  AnalysisResult,
  DownloadProgress,
  MediaFormatOption,
  ProviderAdapter,
  SourceDetection,
} from './types';

const ADAPTERS: ProviderAdapter[] = [
  YouTubeMusicAdapter,
  YouTubeAdapter,
  PinterestAdapter,
  InstagramAdapter,
  FacebookAdapter,
  DirectMediaAdapter,
];

const MAX_DOWNLOAD_BYTES = 500 * 1024 * 1024; // 500 MB safe browser memory ceiling

export class MediaDownloaderEngine {
  detectSource(rawInput: string): SourceDetection {
    const trimmed = rawInput.trim();
    if (!trimmed) {
      return {
        valid: false,
        error: 'Paste a video, audio, or image URL to analyze.',
        providerId: 'unknown',
        sourceName: 'None',
        subtype: '',
        domain: '',
        mediaKind: 'unknown',
        extension: null,
      };
    }

    let parsed: URL;
    try {
      parsed = new URL(trimmed);
    } catch {
      return {
        valid: false,
        error: 'Invalid URL format. Include https:// or http://.',
        providerId: 'unknown',
        sourceName: 'Invalid URL',
        subtype: '',
        domain: '',
        mediaKind: 'unknown',
        extension: null,
      };
    }

    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
      return {
        valid: false,
        error: 'Only http:// and https:// URLs are supported.',
        providerId: 'unknown',
        sourceName: 'Unsupported protocol',
        subtype: '',
        domain: parsed.hostname,
        mediaKind: 'unknown',
        extension: null,
      };
    }

    for (const adapter of ADAPTERS) {
      if (adapter.matches(parsed)) {
        return adapter.detect(parsed);
      }
    }

    const { ext, kind } = detectExtensionAndKind(parsed.pathname);
    return {
      valid: true,
      url: parsed,
      providerId: 'unknown',
      sourceName: parsed.hostname.toLowerCase(),
      subtype: kind === 'unknown' ? 'Unknown webpage or endpoint' : `Direct ${kind}`,
      domain: parsed.hostname.toLowerCase(),
      mediaKind: kind,
      extension: ext,
    };
  }

  getCapabilities(detection: SourceDetection): AdapterCapabilities {
    if (!detection.url) {
      return {
        directDownload: false,
        supportsQualitySelection: false,
        supportsOriginalPreservation: true,
        requiresOfficialExport: false,
        neverCollectsCookies: true,
        note: 'Enter a valid HTTP/HTTPS URL.',
      };
    }
    const adapter = ADAPTERS.find((a) => a.matches(detection.url!));
    if (adapter) return adapter.getCapabilities(detection);
    return {
      directDownload: true,
      supportsQualitySelection: false,
      supportsOriginalPreservation: true,
      requiresOfficialExport: false,
      neverCollectsCookies: true,
      note: 'Unknown host. We will probe the Content-Type header to verify whether it serves a direct media file.',
    };
  }

  async analyze(rawInput: string, signal?: AbortSignal): Promise<AnalysisResult> {
    const detection = this.detectSource(rawInput);
    if (!detection.valid || !detection.url) {
      return {
        detection,
        capabilities: this.getCapabilities(detection),
        status: 'error',
        title: detection.sourceName,
        summary: detection.error || 'Invalid URL.',
        formats: [],
        nextSteps: ['Paste a complete URL starting with https://.'],
        analyzedAt: Date.now(),
      };
    }

    const adapter = ADAPTERS.find((a) => a.matches(detection.url!));
    if (adapter) {
      return adapter.analyze(detection, signal);
    }

    // Unknown URL: probe via DirectMediaAdapter to check Content-Type honestly
    return DirectMediaAdapter.analyze(detection, signal);
  }

  getAvailableFormats(analysis: AnalysisResult): MediaFormatOption[] {
    return analysis.formats;
  }

  async download(
    format: MediaFormatOption,
    onProgress?: (progress: DownloadProgress) => void,
    signal?: AbortSignal,
  ): Promise<Blob> {
    const response = await fetch(format.url, {
      method: 'GET',
      redirect: 'follow',
      signal,
    });

    if (!response.ok) {
      if (response.status === 401 || response.status === 403) {
        throw new Error(`Access denied (HTTP ${response.status}). This resource may require login or an expired token.`);
      }
      if (response.status === 404 || response.status === 410) {
        throw new Error(`File not found or expired (HTTP ${response.status}).`);
      }
      throw new Error(`Remote server returned HTTP ${response.status}.`);
    }

    const contentType = (response.headers.get('content-type') || '').toLowerCase();
    if (contentType.includes('text/html')) {
      throw new Error('Server returned an HTML webpage instead of a media file.');
    }

    const totalHeader = response.headers.get('content-length');
    const totalBytes = totalHeader ? Number(totalHeader) : format.estimatedSizeBytes ?? 0;
    if (totalBytes > MAX_DOWNLOAD_BYTES) {
      throw new Error('File exceeds the 500 MB safe in-browser memory limit. Open the URL directly in a new tab.');
    }

    const startedAt = performance.now();
    let blob: Blob;

    if (response.body && totalBytes > 0) {
      const reader = response.body.getReader();
      const chunks: BlobPart[] = [];
      let loadedBytes = 0;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        if (value) {
          chunks.push(new Uint8Array(value));
          loadedBytes += value.length;
          const elapsedSec = Math.max(0.05, (performance.now() - startedAt) / 1000);
          const speedBps = loadedBytes / elapsedSec;
          onProgress?.({
            loadedBytes,
            totalBytes,
            percent: Math.min(99, Math.round((loadedBytes / totalBytes) * 100)),
            speedBps,
            remainingBytes: Math.max(0, totalBytes - loadedBytes),
            indeterminate: false,
          });
        }
      }

      blob = new Blob(chunks, {
        type: contentType.split(';')[0] || format.mimeType || 'application/octet-stream',
      });
    } else {
      onProgress?.({
        loadedBytes: 0,
        totalBytes: 0,
        percent: -1,
        speedBps: 0,
        remainingBytes: 0,
        indeterminate: true,
      });
      blob = await response.blob();
    }

    this.validateResult(blob, format.mimeType);

    onProgress?.({
      loadedBytes: blob.size,
      totalBytes: blob.size,
      percent: 100,
      speedBps: blob.size / Math.max(0.05, (performance.now() - startedAt) / 1000),
      remainingBytes: 0,
      indeterminate: false,
    });

    return blob;
  }

  validateResult(blob: Blob, expectedMime?: string): void {
    if (!blob || blob.size === 0) {
      throw new Error('Downloaded file is empty (0 bytes).');
    }
    if (blob.type.includes('text/html') && expectedMime && !expectedMime.includes('html')) {
      throw new Error('Received an HTML page instead of the expected media format.');
    }
  }
}

export const downloaderEngine = new MediaDownloaderEngine();
