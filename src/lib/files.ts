export function sanitizeFilename(name: string, fallback = 'void-media'): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 96);
  return cleaned || fallback;
}

export function replaceExtension(filename: string, newExt: string, suffix = ''): string {
  const base = filename.replace(/\.[^.]+$/, '');
  const ext = newExt.startsWith('.') ? newExt.slice(1) : newExt;
  return `${sanitizeFilename(base)}${suffix}.${ext.toLowerCase()}`;
}

export function getExtension(filename: string): string {
  const match = /\.([^.]+)$/.exec(filename);
  return match ? match[1].toLowerCase() : '';
}

export function triggerBlobDownload(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = sanitizeFilename(filename, 'download');
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 4000);
}

export function validateFileSize(file: File, maxBytes: number): string | null {
  if (file.size === 0) {
    return 'The selected file is empty (0 bytes).';
  }
  if (file.size > maxBytes) {
    const maxMb = Math.round(maxBytes / (1024 * 1024));
    const fileMb = (file.size / (1024 * 1024)).toFixed(1);
    return `File is too large for safe in-browser processing (${fileMb} MB). Recommended limit for this tool is ${maxMb} MB.`;
  }
  return null;
}

export const FILE_LIMITS = {
  IMAGE_MAX: 60 * 1024 * 1024, // 60 MB
  AUDIO_MAX: 180 * 1024 * 1024, // 180 MB
  VIDEO_LOCAL_MAX: 350 * 1024 * 1024, // 350 MB for native video ops
  VIDEO_FFMPEG_MAX: 150 * 1024 * 1024, // 150 MB for WASM transcoding
  GIF_VIDEO_MAX: 150 * 1024 * 1024, // 150 MB
} as const;
