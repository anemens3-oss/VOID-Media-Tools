/**
 * Client for the optional self-hosted FastAPI + yt-dlp + FFmpeg backend (`backend/`).
 * Configure via `VITE_BACKEND_URL` (e.g. `http://localhost:8000`).
 * Never required for local Image, Audio, Video, or direct CORS-accessible media tools.
 */

export interface BackendHealth {
  status: string;
  ytdlp: boolean;
  ffmpeg: boolean;
  aiUpscale?: boolean;
  aiVideoUpscale?: boolean;
  activeJobs: number;
}

export interface BackendAnalyzeFormat {
  id: string;
  kind: 'video' | 'audio' | 'image';
  qualityLabel: string;
  container: string;
  mimeType: string;
  resolution: string | null;
  fps: number | null;
  videoCodec: string | null;
  audioCodec: string | null;
  estimatedSizeBytes: number | null;
  hasAudio: boolean;
  hasVideo: boolean;
  requiresMuxing: boolean;
  isOriginal: boolean;
  upscaleMode?: 'original' | 'available' | 'ai-upscale' | 'ai-unavailable';
  targetWidth?: number | null;
  targetHeight?: number | null;
  estimatedSeconds?: number | null;
}

export interface BackendAnalyzeResult {
  title: string;
  thumbnail: string | null;
  duration: number | null;
  uploader: string | null;
  extractor: string;
  webpageUrl: string;
  formats: BackendAnalyzeFormat[];
}

export interface BackendJob {
  id: string;
  status: 'queued' | 'downloading' | 'merging' | 'completed' | 'cancelled' | 'error';
  progress: number;
  speed: string | null;
  eta: string | null;
  stage: string;
  fileName: string | null;
  fileSize: number | null;
  error: string | null;
}

const rawBase = (import.meta.env.VITE_BACKEND_URL as string | undefined) ?? '';
export const BACKEND_BASE = rawBase.replace(/\/+$/, '');

export const TURNSTILE_SITE_KEY = ((import.meta.env.VITE_TURNSTILE_SITE_KEY as string | undefined) ?? '').trim();

export function isTurnstileConfigured(): boolean {
  return TURNSTILE_SITE_KEY.length > 0;
}

export function isBackendConfigured(): boolean {
  return BACKEND_BASE.length > 0;
}

export async function checkBackendHealth(signal?: AbortSignal): Promise<BackendHealth | null> {
  if (!BACKEND_BASE) return null;
  try {
    const res = await fetch(`${BACKEND_BASE}/api/health`, { signal });
    if (!res.ok) return null;
    return (await res.json()) as BackendHealth;
  } catch {
    return null;
  }
}

export async function backendAnalyze(
  url: string,
  signal?: AbortSignal,
  turnstileToken?: string | null,
): Promise<BackendAnalyzeResult> {
  const res = await fetch(`${BACKEND_BASE}/api/analyze`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ url, turnstileToken: turnstileToken || undefined }),
    signal,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { detail?: string }).detail || `Backend returned HTTP ${res.status}`);
  }
  return data as BackendAnalyzeResult;
}

export async function backendStartDownload(params: {
  url: string;
  formatId?: string;
  audioFormat?: 'mp3' | 'm4a' | 'opus' | 'wav' | 'flac';
  audioBitrate?: 128 | 192 | 256 | 320;
  title?: string;
  turnstileToken?: string | null;
}): Promise<BackendJob> {
  const res = await fetch(`${BACKEND_BASE}/api/download`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ...params,
      turnstileToken: params.turnstileToken || undefined,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { detail?: string }).detail || `Failed to create download job (HTTP ${res.status})`);
  }
  return data as BackendJob;
}

export async function backendGetJob(jobId: string, signal?: AbortSignal): Promise<BackendJob> {
  const res = await fetch(`${BACKEND_BASE}/api/jobs/${encodeURIComponent(jobId)}`, { signal });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { detail?: string }).detail || `Job lookup failed (HTTP ${res.status})`);
  }
  return data as BackendJob;
}

export async function backendCancelJob(jobId: string): Promise<void> {
  await fetch(`${BACKEND_BASE}/api/jobs/${encodeURIComponent(jobId)}`, { method: 'DELETE' });
}

export function backendJobFileUrl(jobId: string): string {
  return `${BACKEND_BASE}/api/jobs/${encodeURIComponent(jobId)}/file`;
}
