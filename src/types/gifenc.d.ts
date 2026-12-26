declare module 'gifenc' {
  export interface QuantizeOptions {
    format?: 'rgb444' | 'rgb565' | 'rgba4444';
  }
  export interface ApplyPaletteOptions {
    format?: 'rgb444' | 'rgb565' | 'rgba4444';
  }
  export interface WriteFrameOptions {
    palette?: number[][];
    delay?: number;
    repeat?: number;
    dispose?: number;
    transparent?: boolean;
    transparentIndex?: number;
  }
  export interface GifEncoder {
    writeFrame(index: Uint8Array, width: number, height: number, opts?: WriteFrameOptions): void;
    finish(): void;
    bytes(): Uint8Array;
    bytesView(): Uint8Array;
  }
  export function GIFEncoder(): GifEncoder;
  export function quantize(rgba: Uint8ClampedArray | Uint8Array, maxColors: number, opts?: QuantizeOptions): number[][];
  export function applyPalette(
    rgba: Uint8ClampedArray | Uint8Array,
    palette: number[][],
    format?: 'rgb444' | 'rgb565' | 'rgba4444',
  ): Uint8Array;
}
