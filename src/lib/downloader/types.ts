export type ProviderId =
  | 'youtube'
  | 'youtube-music'
  | 'pinterest'
  | 'direct'
  | 'unknown';

export type MediaKind = 'video' | 'audio' | 'image' | 'unknown';

export interface AdapterCapabilities {
  directDownload: boolean;
  supportsQualitySelection: boolean;
  supportsOriginalPreservation: boolean;
  requiresOfficialExport: boolean;
  neverCollectsCookies: true;
  note: string;
}

export interface SourceDetection {
  valid: boolean;
  error?: string;
  url?: URL;
  providerId: ProviderId;
  sourceName: string;
  subtype: string;
  domain: string;
  mediaKind: MediaKind;
  extension: string | null;
}

export interface MediaFormatOption {
  id: string;
  label: string;
  qualityLabel: string;
  container: string;
  mimeType: string;
  resolution?: string;
  fps?: number;
  videoCodec?: string;
  audioCodec?: string;
  sampleRate?: number;
  channels?: number;
  estimatedSizeBytes?: number;
  hasAudio: boolean;
  hasVideo: boolean;
  requiresMuxing: boolean;
  isOriginal: boolean;
  upscaleMode?: 'original' | 'available' | 'ai-upscale' | 'ai-unavailable';
  estimatedSeconds?: number;
  url: string;
  fileName: string;
}

export interface ProbeDetails {
  httpStatus?: number;
  finalUrl?: string;
  contentType?: string;
  contentLength?: number;
  acceptRanges?: boolean;
  corsBlocked?: boolean;
  probeError?: string;
}

export interface AnalysisResult {
  detection: SourceDetection;
  capabilities: AdapterCapabilities;
  status: 'ready' | 'restricted' | 'cors-blocked' | 'error' | 'not-media';
  title: string;
  summary: string;
  formats: MediaFormatOption[];
  nextSteps: string[];
  platformRoute?: string;
  probe?: ProbeDetails;
  previewUrl?: string;
  dimensions?: { width: number; height: number };
  durationSec?: number;
  analyzedAt: number;
}

export interface DownloadProgress {
  loadedBytes: number;
  totalBytes: number;
  percent: number;
  speedBps: number;
  remainingBytes: number;
  indeterminate: boolean;
}

export interface ProviderAdapter {
  id: ProviderId;
  name: string;
  matches(url: URL): boolean;
  detect(url: URL): SourceDetection;
  getCapabilities(detection: SourceDetection): AdapterCapabilities;
  analyze(detection: SourceDetection, signal?: AbortSignal): Promise<AnalysisResult>;
}

export interface HistoryEntry {
  url: string;
  sourceName: string;
  subtype: string;
  providerId: ProviderId;
  status: AnalysisResult['status'];
  timestamp: number;
}
