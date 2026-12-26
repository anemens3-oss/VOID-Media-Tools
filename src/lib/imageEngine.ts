export type ImageFormat = 'png' | 'jpeg' | 'webp' | 'avif';

export const IMAGE_MIME: Record<ImageFormat, string> = {
  png: 'image/png',
  jpeg: 'image/jpeg',
  webp: 'image/webp',
  avif: 'image/avif',
};

export const IMAGE_EXT: Record<ImageFormat, string> = {
  png: 'png',
  jpeg: 'jpg',
  webp: 'webp',
  avif: 'avif',
};

export async function supportsImageEncoding(format: ImageFormat): Promise<boolean> {
  if (format === 'png' || format === 'jpeg') return true;
  const canvas = document.createElement('canvas');
  canvas.width = 4;
  canvas.height = 4;
  const ctx = canvas.getContext('2d');
  if (!ctx) return false;
  ctx.fillStyle = '#4C8DFF';
  ctx.fillRect(0, 0, 4, 4);
  return new Promise((resolve) => {
    try {
      canvas.toBlob(
        (blob) => {
          resolve(Boolean(blob && blob.type === IMAGE_MIME[format]));
        },
        IMAGE_MIME[format],
        0.8,
      );
    } catch {
      resolve(false);
    }
  });
}

export async function loadImageDimensions(file: Blob): Promise<{
  width: number;
  height: number;
  url: string;
}> {
  const url = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Could not decode this image file. It may be corrupted or unsupported by your browser.'));
      img.src = url;
    });
    return {
      width: img.naturalWidth,
      height: img.naturalHeight,
      url,
    };
  } catch (err) {
    URL.revokeObjectURL(url);
    throw err;
  }
}

export function canvasToBlob(canvas: HTMLCanvasElement, mime: string, quality?: number): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) {
          reject(new Error(`Browser failed to encode output as ${mime}.`));
          return;
        }
        resolve(blob);
      },
      mime,
      quality,
    );
  });
}

export async function renderImageTransform(
  file: Blob,
  options: {
    format: ImageFormat;
    quality?: number; // 0..1
    width?: number;
    height?: number;
    background?: string; // fill background for JPEG
    crop?: { x: number; y: number; width: number; height: number };
    rotateDeg?: number; // 0 | 90 | 180 | 270
    flipH?: boolean;
    flipV?: boolean;
  },
): Promise<{ blob: Blob; width: number; height: number; mimeType: string }> {
  const imgUrl = URL.createObjectURL(file);
  try {
    const img = new Image();
    img.decoding = 'async';
    await new Promise<void>((resolve, reject) => {
      img.onload = () => resolve();
      img.onerror = () => reject(new Error('Unable to load image for processing.'));
      img.src = imgUrl;
    });

    const sx = options.crop ? Math.max(0, Math.round(options.crop.x)) : 0;
    const sy = options.crop ? Math.max(0, Math.round(options.crop.y)) : 0;
    const sw = options.crop
      ? Math.max(1, Math.min(img.naturalWidth - sx, Math.round(options.crop.width)))
      : img.naturalWidth;
    const sh = options.crop
      ? Math.max(1, Math.min(img.naturalHeight - sy, Math.round(options.crop.height)))
      : img.naturalHeight;

    const rot = ((options.rotateDeg ?? 0) % 360 + 360) % 360;
    const isRightAngle = rot === 90 || rot === 270;

    const baseW = options.width ? Math.max(1, Math.round(options.width)) : sw;
    const baseH = options.height ? Math.max(1, Math.round(options.height)) : sh;

    const outW = isRightAngle ? baseH : baseW;
    const outH = isRightAngle ? baseW : baseH;

    const canvas = document.createElement('canvas');
    canvas.width = outW;
    canvas.height = outH;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas 2D context is unavailable in this browser.');

    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';

    if (options.format === 'jpeg' || options.background) {
      ctx.fillStyle = options.background ?? '#08090B';
      ctx.fillRect(0, 0, outW, outH);
    }

    ctx.save();
    ctx.translate(outW / 2, outH / 2);
    if (rot) ctx.rotate((rot * Math.PI) / 180);
    ctx.scale(options.flipH ? -1 : 1, options.flipV ? -1 : 1);
    ctx.drawImage(img, sx, sy, sw, sh, -baseW / 2, -baseH / 2, baseW, baseH);
    ctx.restore();

    const targetMime = IMAGE_MIME[options.format];
    const quality = options.format === 'png' ? undefined : (options.quality ?? 0.85);
    const blob = await canvasToBlob(canvas, targetMime, quality);

    return {
      blob,
      width: outW,
      height: outH,
      mimeType: blob.type || targetMime,
    };
  } finally {
    URL.revokeObjectURL(imgUrl);
  }
}
