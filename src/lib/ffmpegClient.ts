import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

export type EngineStatus = 'idle' | 'loading' | 'ready' | 'error';

export type ConversionStage =
  | 'Reading video'
  | 'Decoding'
  | 'Encoding video'
  | 'Processing audio'
  | 'Finalizing file';

export type VideoQualityProfile = 'fast' | 'balanced' | 'high';

let ffmpegInstance: FFmpeg | null = null;
let engineStatus: EngineStatus = 'idle';
let loadPromise: Promise<FFmpeg> | null = null;
let activeProgressCb: ((pct: number) => void) | null = null;
let activeStageCb: ((stage: ConversionStage) => void) | null = null;

export function getEngineStatus(): EngineStatus {
  return engineStatus;
}

export function detectWebCodecsSupport(): boolean {
  return typeof window !== 'undefined' && 'VideoEncoder' in window && 'VideoDecoder' in window;
}

export async function preloadFFmpeg(onStatus?: (status: EngineStatus) => void): Promise<FFmpeg> {
  if (ffmpegInstance && engineStatus === 'ready') {
    onStatus?.('ready');
    return ffmpegInstance;
  }

  if (loadPromise) {
    onStatus?.('loading');
    return loadPromise;
  }

  engineStatus = 'loading';
  onStatus?.('loading');

  loadPromise = (async () => {
    const ffmpeg = new FFmpeg();

    ffmpeg.on('progress', ({ progress }) => {
      if (Number.isFinite(progress) && activeProgressCb) {
        activeProgressCb(Math.max(0, Math.min(99, Math.round(progress * 100))));
      }
    });

    ffmpeg.on('log', ({ message }) => {
      if (!activeStageCb || !message) return;
      if (message.includes('Input #0')) {
        activeStageCb('Reading video');
      } else if (message.includes('Stream mapping:')) {
        activeStageCb('Decoding');
      } else if (message.includes('frame=') || message.includes('size=')) {
        activeStageCb('Encoding video');
      } else if (message.includes('video:') && message.includes('audio:')) {
        activeStageCb('Finalizing file');
      }
    });

    const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
    try {
      const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
      const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
      await ffmpeg.load({ coreURL, wasmURL });
      ffmpegInstance = ffmpeg;
      engineStatus = 'ready';
      onStatus?.('ready');
      return ffmpeg;
    } catch {
      engineStatus = 'error';
      loadPromise = null;
      onStatus?.('error');
      throw new Error(
        'Could not load the FFmpeg WebAssembly engine. Check your connection or use instant native tools like Video to GIF, Thumbnail Extractor, or Video Metadata.',
      );
    }
  })();

  return loadPromise;
}

export function terminateFFmpeg(): void {
  activeProgressCb = null;
  activeStageCb = null;
  loadPromise = null;
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate();
    } catch {
      // ignore
    }
    ffmpegInstance = null;
  }
  engineStatus = 'idle';
}

export function buildVideoConvertArgs(options: {
  inputName: string;
  outputName: string;
  format: 'mp4' | 'webm' | 'mov' | 'mkv';
  profile: VideoQualityProfile;
  maxHeight?: number; // 0 = original
  audioMode?: 'auto' | 'encode' | 'mute';
  detectedCodecs?: string[];
}): string[] {
  const { inputName, outputName, format, profile, maxHeight = 0, audioMode = 'auto', detectedCodecs = [] } = options;

  const args: string[] = ['-i', inputName];
  if (maxHeight > 0) {
    args.push('-vf', `scale=-2:'min(${maxHeight},ih)'`);
  }

  const hasOpusOrVorbis = detectedCodecs.some((c) => /opus|vorbis/i.test(c));
  const hasAac = detectedCodecs.some((c) => /aac/i.test(c));

  if (format === 'webm') {
    if (profile === 'fast') {
      // Benchmarked ~2.9x faster than default libvpx in single-threaded mode
      args.push(
        '-c:v', 'libvpx',
        '-deadline', 'realtime',
        '-cpu-used', '8',
        '-lag-in-frames', '0',
        '-g', '240',
        '-b:v', '1.5M',
      );
    } else if (profile === 'balanced') {
      // Benchmarked ~2.5x faster than default libvpx with higher visual stability
      args.push(
        '-c:v', 'libvpx',
        '-deadline', 'realtime',
        '-cpu-used', '5',
        '-crf', '30',
        '-b:v', '1.8M',
      );
    } else {
      // High Quality VP9 (significantly smaller/sharper per bit, slower in WASM)
      args.push(
        '-c:v', 'libvpx-vp9',
        '-deadline', 'good',
        '-cpu-used', '4',
        '-crf', '30',
        '-b:v', '0',
      );
    }

    if (audioMode === 'mute') {
      args.push('-an');
    } else if (audioMode === 'auto' && hasOpusOrVorbis) {
      args.push('-c:a', 'copy');
    } else {
      args.push('-c:a', 'libopus', '-b:a', profile === 'fast' ? '96k' : profile === 'balanced' ? '128k' : '160k');
    }
  } else {
    // MP4 / MOV / MKV
    const preset = profile === 'fast' ? 'ultrafast' : profile === 'balanced' ? 'veryfast' : 'fast';
    const crf = profile === 'fast' ? '28' : profile === 'balanced' ? '23' : '19';
    args.push('-c:v', 'libx264', '-preset', preset, '-crf', crf, '-pix_fmt', 'yuv420p');

    if (audioMode === 'mute') {
      args.push('-an');
    } else if (audioMode === 'auto' && hasAac) {
      args.push('-c:a', 'copy');
    } else {
      args.push('-c:a', 'aac', '-b:a', profile === 'fast' ? '96k' : profile === 'balanced' ? '128k' : '192k');
    }

    if (format === 'mp4' || format === 'mov') {
      args.push('-movflags', '+faststart');
    }
  }

  args.push('-y', outputName);
  return args;
}

export async function runFFmpegCommand(
  inputFile: File,
  inputName: string,
  outputName: string,
  args: string[],
  outputMime: string,
  onProgress?: (pct: number) => void,
  onStage?: (stage: ConversionStage) => void,
  onEngineStatus?: (status: EngineStatus) => void,
): Promise<{ blob: Blob; elapsedMs: number }> {
  const ffmpeg = await preloadFFmpeg(onEngineStatus);
  activeProgressCb = onProgress ?? null;
  activeStageCb = onStage ?? null;

  const startedAt = performance.now();
  try {
    onStage?.('Reading video');
    const data = await fetchFile(inputFile);
    await ffmpeg.writeFile(inputName, data);

    onStage?.('Encoding video');
    const exitCode = await ffmpeg.exec(args);
    if (exitCode !== 0) {
      throw new Error(
        'FFmpeg could not convert this file with the selected settings. Try switching profile or choosing MP4 / WebM output.',
      );
    }

    onStage?.('Finalizing file');
    const outData = await ffmpeg.readFile(outputName);
    const elapsedMs = performance.now() - startedAt;

    if (typeof outData === 'string') {
      return { blob: new Blob([outData], { type: outputMime }), elapsedMs };
    }
    return { blob: new Blob([new Uint8Array(outData)], { type: outputMime }), elapsedMs };
  } finally {
    activeProgressCb = null;
    activeStageCb = null;
    try {
      await ffmpeg.deleteFile(inputName);
    } catch {
      // ignore
    }
    try {
      await ffmpeg.deleteFile(outputName);
    } catch {
      // ignore
    }
  }
}
