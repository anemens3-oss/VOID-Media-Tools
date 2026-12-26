import { Mp3Encoder } from 'lamejs';

export type AudioOutputFormat = 'mp3' | 'wav' | 'ogg' | 'm4a';

export async function decodeMediaAudio(file: Blob): Promise<AudioBuffer> {
  const arrayBuffer = await file.arrayBuffer();
  const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const buffer = await ctx.decodeAudioData(arrayBuffer.slice(0));
    return buffer;
  } catch {
    throw new Error(
      'Unable to decode audio from this file. The format or codec may not be supported by your browser.',
    );
  } finally {
    void ctx.close().catch(() => {});
  }
}

export async function renderAudioBuffer(
  source: AudioBuffer,
  options: {
    startSec?: number;
    endSec?: number;
    sampleRate?: number;
    channels?: 1 | 2;
    fadeInSec?: number;
    fadeOutSec?: number;
    normalize?: boolean;
    compress?: boolean;
  } = {},
): Promise<AudioBuffer> {
  const start = Math.max(0, Math.min(source.duration, options.startSec ?? 0));
  const end = Math.max(start + 0.05, Math.min(source.duration, options.endSec ?? source.duration));
  const duration = end - start;
  const targetSampleRate = options.sampleRate ?? source.sampleRate;
  const targetChannels = options.channels ?? (source.numberOfChannels >= 2 ? 2 : 1);
  const frameCount = Math.max(1, Math.ceil(duration * targetSampleRate));

  const offline = new OfflineAudioContext(targetChannels, frameCount, targetSampleRate);
  const srcNode = offline.createBufferSource();
  srcNode.buffer = source;

  const gainNode = offline.createGain();
  const now = 0;
  gainNode.gain.setValueAtTime(1, now);

  if (options.fadeInSec && options.fadeInSec > 0) {
    const fi = Math.min(options.fadeInSec, duration / 2);
    gainNode.gain.setValueAtTime(0.0001, now);
    gainNode.gain.linearRampToValueAtTime(1, now + fi);
  }
  if (options.fadeOutSec && options.fadeOutSec > 0) {
    const fo = Math.min(options.fadeOutSec, duration / 2);
    gainNode.gain.setValueAtTime(1, Math.max(0, duration - fo));
    gainNode.gain.linearRampToValueAtTime(0.0001, duration);
  }

  let tail: AudioNode = srcNode;
  if (options.compress) {
    const comp = offline.createDynamicsCompressor();
    comp.threshold.setValueAtTime(-20, now);
    comp.knee.setValueAtTime(24, now);
    comp.ratio.setValueAtTime(4, now);
    comp.attack.setValueAtTime(0.005, now);
    comp.release.setValueAtTime(0.18, now);
    tail.connect(comp);
    tail = comp;
  }

  tail.connect(gainNode);
  gainNode.connect(offline.destination);
  srcNode.start(0, start, duration);

  const rendered = await offline.startRendering();

  if (options.normalize) {
    let peak = 0;
    for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
      const data = rendered.getChannelData(ch);
      for (let i = 0; i < data.length; i++) {
        const v = Math.abs(data[i]);
        if (v > peak) peak = v;
      }
    }
    if (peak > 0.001) {
      const factor = 0.94 / peak;
      for (let ch = 0; ch < rendered.numberOfChannels; ch++) {
        const data = rendered.getChannelData(ch);
        for (let i = 0; i < data.length; i++) {
          data[i] = Math.max(-1, Math.min(1, data[i] * factor));
        }
      }
    }
  }

  return rendered;
}

export function encodeWavBlob(buffer: AudioBuffer): Blob {
  const numChannels = buffer.numberOfChannels;
  const sampleRate = buffer.sampleRate;
  const numSamples = buffer.length;
  const bytesPerSample = 2; // 16-bit PCM
  const blockAlign = numChannels * bytesPerSample;
  const dataSize = numSamples * blockAlign;
  const arrayBuffer = new ArrayBuffer(44 + dataSize);
  const view = new DataView(arrayBuffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) view.setUint8(offset + i, str.charCodeAt(i));
  };

  writeStr(0, 'RIFF');
  view.setUint32(4, 36 + dataSize, true);
  writeStr(8, 'WAVE');
  writeStr(12, 'fmt ');
  view.setUint32(16, 16, true);
  view.setUint16(20, 1, true); // PCM
  view.setUint16(22, numChannels, true);
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * blockAlign, true);
  view.setUint16(32, blockAlign, true);
  view.setUint16(34, 16, true);
  writeStr(36, 'data');
  view.setUint32(40, dataSize, true);

  const channels: Float32Array[] = [];
  for (let ch = 0; ch < numChannels; ch++) {
    channels.push(buffer.getChannelData(ch));
  }

  let offset = 44;
  for (let i = 0; i < numSamples; i++) {
    for (let ch = 0; ch < numChannels; ch++) {
      const s = Math.max(-1, Math.min(1, channels[ch][i]));
      view.setInt16(offset, s < 0 ? s * 0x8000 : s * 0x7fff, true);
      offset += 2;
    }
  }

  return new Blob([arrayBuffer], { type: 'audio/wav' });
}

function floatToInt16(input: Float32Array): Int16Array {
  const out = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const s = Math.max(-1, Math.min(1, input[i]));
    out[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
  }
  return out;
}

export async function encodeMp3Blob(
  buffer: AudioBuffer,
  kbps = 192,
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  const channels = buffer.numberOfChannels >= 2 ? 2 : 1;
  const sampleRate = buffer.sampleRate;
  const encoder = new Mp3Encoder(channels, sampleRate, kbps);

  const left = floatToInt16(buffer.getChannelData(0));
  const right = channels === 2 ? floatToInt16(buffer.getChannelData(1)) : undefined;

  const blockSize = 1152 * 4;
  const mp3Parts: BlobPart[] = [];
  const total = left.length;

  for (let i = 0; i < total; i += blockSize) {
    if (signal?.aborted) {
      throw new DOMException('Encoding cancelled', 'AbortError');
    }
    const leftChunk = left.subarray(i, i + blockSize);
    const encoded = right
      ? encoder.encodeBuffer(leftChunk, right.subarray(i, i + blockSize))
      : encoder.encodeBuffer(leftChunk);
    if (encoded.length > 0) {
      const copy = new Uint8Array(encoded.length);
      copy.set(encoded);
      mp3Parts.push(copy);
    }
    if (onProgress && i % (blockSize * 4) === 0) {
      onProgress(Math.min(96, Math.round((i / total) * 95)));
      await new Promise((r) => setTimeout(r, 0));
    }
  }

  const end = encoder.flush();
  if (end.length > 0) {
    const copy = new Uint8Array(end.length);
    copy.set(end);
    mp3Parts.push(copy);
  }
  onProgress?.(100);

  return new Blob(mp3Parts, { type: 'audio/mpeg' });
}

export function detectRecordedAudioMime(format: 'ogg' | 'm4a'): string | null {
  if (typeof MediaRecorder === 'undefined') return null;
  const candidates =
    format === 'ogg'
      ? ['audio/ogg;codecs=opus', 'audio/webm;codecs=opus', 'audio/webm']
      : ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus'];
  for (const mime of candidates) {
    if (MediaRecorder.isTypeSupported(mime)) return mime;
  }
  return null;
}

export async function recordAudioBuffer(
  buffer: AudioBuffer,
  mimeType: string,
  audioBitsPerSecond = 128000,
  onProgress?: (pct: number) => void,
  signal?: AbortSignal,
): Promise<Blob> {
  const ctx = new AudioContext();
  const dest = ctx.createMediaStreamDestination();
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.connect(dest);

  const recorder = new MediaRecorder(dest.stream, { mimeType, audioBitsPerSecond });
  const chunks: BlobPart[] = [];
  recorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise<Blob>((resolve, reject) => {
    const startTime = performance.now();
    const durationMs = buffer.duration * 1000;
    const timer = window.setInterval(() => {
      const elapsed = performance.now() - startTime;
      onProgress?.(Math.min(98, Math.round((elapsed / Math.max(100, durationMs)) * 100)));
    }, 150);

    const cleanup = () => {
      window.clearInterval(timer);
      void ctx.close().catch(() => {});
    };

    const onAbort = () => {
      if (recorder.state !== 'inactive') recorder.stop();
      cleanup();
      reject(new DOMException('Recording cancelled', 'AbortError'));
    };

    signal?.addEventListener('abort', onAbort, { once: true });

    recorder.onstop = () => {
      signal?.removeEventListener('abort', onAbort);
      cleanup();
      onProgress?.(100);
      resolve(new Blob(chunks, { type: mimeType.split(';')[0] }));
    };

    recorder.onerror = () => {
      signal?.removeEventListener('abort', onAbort);
      cleanup();
      reject(new Error('Browser MediaRecorder failed while encoding audio.'));
    };

    src.onended = () => {
      if (recorder.state !== 'inactive') recorder.stop();
    };

    recorder.start();
    src.start(0);
  });
}

export function extractPeaks(buffer: AudioBuffer, bars = 120): number[] {
  const data = buffer.getChannelData(0);
  const step = Math.max(1, Math.floor(data.length / bars));
  const peaks: number[] = [];
  let max = 0;

  for (let i = 0; i < bars; i++) {
    const start = i * step;
    let peak = 0;
    for (let j = 0; j < step; j++) {
      const idx = start + j;
      if (idx >= data.length) break;
      const v = Math.abs(data[idx]);
      if (v > peak) peak = v;
    }
    peaks.push(peak);
    if (peak > max) max = peak;
  }

  return peaks.map((p) => (max > 0 ? p / max : 0.1));
}

export async function parseSimpleAudioTags(file: File): Promise<{
  title?: string;
  artist?: string;
  album?: string;
  year?: string;
  hasId3?: boolean;
}> {
  const slice = file.slice(0, Math.min(file.size, 65536));
  const buf = await slice.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const decoder = new TextDecoder('utf-8', { fatal: false });
  const latin1 = new TextDecoder('iso-8859-1');

  const tags: {
    title?: string;
    artist?: string;
    album?: string;
    year?: string;
    hasId3?: boolean;
  } = {};

  // Check ID3v2 header
  if (bytes.length > 10 && bytes[0] === 0x49 && bytes[1] === 0x44 && bytes[2] === 0x33) {
    tags.hasId3 = true;
    const version = bytes[3];
    const tagSize =
      ((bytes[6] & 0x7f) << 21) |
      ((bytes[7] & 0x7f) << 14) |
      ((bytes[8] & 0x7f) << 7) |
      (bytes[9] & 0x7f);
    let offset = 10;
    const limit = Math.min(bytes.length, 10 + tagSize);

    while (offset + 10 <= limit) {
      const frameId = latin1.decode(bytes.subarray(offset, offset + 4));
      if (!/^[A-Z0-9]{4}$/.test(frameId)) break;

      const frameSize =
        version === 4
          ? ((bytes[offset + 4] & 0x7f) << 21) |
            ((bytes[offset + 5] & 0x7f) << 14) |
            ((bytes[offset + 6] & 0x7f) << 7) |
            (bytes[offset + 7] & 0x7f)
          : (bytes[offset + 4] << 24) |
            (bytes[offset + 5] << 16) |
            (bytes[offset + 6] << 8) |
            bytes[offset + 7];

      if (frameSize <= 0 || offset + 10 + frameSize > limit) break;

      const payload = bytes.subarray(offset + 10, offset + 10 + frameSize);
      const encoding = payload[0];
      const textBytes = payload.subarray(1);
      const value = (encoding === 0 ? latin1.decode(textBytes) : decoder.decode(textBytes))
        .replace(/\0/g, '')
        .trim();

      if (frameId === 'TIT2' && value) tags.title = value;
      if (frameId === 'TPE1' && value) tags.artist = value;
      if (frameId === 'TALB' && value) tags.album = value;
      if ((frameId === 'TDRC' || frameId === 'TYER') && value) tags.year = value.slice(0, 4);

      offset += 10 + frameSize;
    }
  }

  return tags;
}
