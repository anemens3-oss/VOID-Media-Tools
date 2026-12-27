/**
 * Официальный асинхронный загрузчик Рекламной сети Яндекса (`context.js`).
 * Загружается ровно один раз и ТОЛЬКО при включённой рекламе и наличии согласия пользователя.
 */

const YANDEX_CONTEXT_SRC = 'https://yandex.ru/ads/system/context.js';

interface YaRenderOptions {
  blockId: string;
  renderTo?: string;
  type?: 'fullscreen';
  platform?: 'desktop' | 'touch';
  darkTheme?: boolean;
  onClose?: () => void;
  onError?: (err: unknown) => void;
}

declare global {
  interface Window {
    yaContextCb?: Array<() => void>;
    Ya?: {
      Context?: {
        AdvManager?: {
          render: (options: YaRenderOptions) => void;
          getPlatform?: () => 'desktop' | 'touch';
        };
      };
    };
  }
}

let loaderPromise: Promise<boolean> | null = null;

export function loadYandexContextScript(): Promise<boolean> {
  if (typeof window === 'undefined') return Promise.resolve(false);
  if (window.Ya?.Context?.AdvManager) return Promise.resolve(true);
  if (loaderPromise) return loaderPromise;

  window.yaContextCb = window.yaContextCb || [];

  loaderPromise = new Promise<boolean>((resolve) => {
    const existing = document.querySelector<HTMLScriptElement>(`script[src="${YANDEX_CONTEXT_SRC}"]`);
    if (existing) {
      existing.addEventListener('load', () => resolve(true), { once: true });
      existing.addEventListener('error', () => resolve(false), { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = YANDEX_CONTEXT_SRC;
    script.async = true;
    script.crossOrigin = 'anonymous';
    script.addEventListener('load', () => resolve(true), { once: true });
    script.addEventListener(
      'error',
      () => {
        loaderPromise = null;
        resolve(false);
      },
      { once: true },
    );
    document.head.appendChild(script);
  });

  return loaderPromise;
}
