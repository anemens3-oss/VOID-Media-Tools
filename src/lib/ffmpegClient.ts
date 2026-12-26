import { FFmpeg } from '@ffmpeg/ffmpeg';
import { fetchFile, toBlobURL } from '@ffmpeg/util';

let ffmpegInstance: FFmpeg | null = null;
let loaded = false;

export async function getFFmpeg(
  onProgress?: (pct: number) => void,
  onStatus?: (msg: string) => void,
): Promise<FFmpeg> {
  if (ffmpegInstance && loaded) {
    return ffmpegInstance;
  }

  onStatus?.('Loading FFmpeg WebAssembly engine (first use only)...');
  const ffmpeg = new FFmpeg();

  ffmpeg.on('progress', ({ progress }) => {
    if (Number.isFinite(progress)) {
      onProgress?.(Math.max(0, Math.min(99, Math.round(progress * 100))));
    }
  });

  const baseURL = 'https://cdn.jsdelivr.net/npm/@ffmpeg/core@0.12.6/dist/esm';
  try {
    const coreURL = await toBlobURL(`${baseURL}/ffmpeg-core.js`, 'text/javascript');
    const wasmURL = await toBlobURL(`${baseURL}/ffmpeg-core.wasm`, 'application/wasm');
    await ffmpeg.load({ coreURL, wasmURL });
  } catch {
    throw new Error(
      'Unable to load the FFmpeg WebAssembly engine. Check your internet connection or try an instant native browser tool like Video to GIF, Thumbnail Extractor, or Video Metadata.',
    );
  }

  ffmpegInstance = ffmpeg;
  loaded = true;
  return ffmpeg;
}

export function terminateFFmpeg(): void {
  if (ffmpegInstance) {
    try {
      ffmpegInstance.terminate();
    } catch {
      // ignore
    }
    ffmpegInstance = null;
    loaded = false;
  }
}

export async function runFFmpegCommand(
  inputFile: File,
  inputName: string,
  outputName: string,
  args: string[],
  outputMime: string,
  onProgress?: (pct: number) => void,
  onStatus?: (msg: string) => void,
): Promise<Blob> {
  const ffmpeg = await getFFmpeg(onProgress, onStatus);

  onStatus?.('Preparing input file in local memory...');
  const data = await fetchFile(inputFile);
  await ffmpeg.writeFile(inputName, data);

  onStatus?.('Processing video locally...');
  const exitCode = await ffmpeg.exec(args);
  if (exitCode !== 0) {
    try {
      await ffmpeg.deleteFile(inputName);
    } catch {
      // ignore
    }
    throw new Error(
      'FFmpeg could not process this file with the selected settings. Try choosing MP4 or WebM output.',
    );
  }

  const outData = await ffmpeg.readFile(outputName);
  try {
    await ffmpeg.deleteFile(inputName);
    await ffmpeg.deleteFile(outputName);
  } catch {
    // ignore
  }

  if (typeof outData === 'string') {
    return new Blob([outData], { type: outputMime });
  }
  return new Blob([new Uint8Array(outData)], { type: outputMime });
}
