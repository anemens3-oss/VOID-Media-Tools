/**
 * Официальный асинхронный загрузчик Рекламной сети Яндекса (`context.js`).
 * Загружается ровно один раз и ТОЛЬКО при включённой рекламе и наличии согласия пользователя.
 */

const YANDEX_CONTEXT_SRC = 'https://yandex.ru/ads/system/context.js';
const YANDEX_AP_LOADER_SRC = 'https://yandex.ru/ads/system/ap-loader.js';

interface YaRenderOptions {
  blockId: string;
  renderTo?: string;
  type?: 'fullscreen';
  platform?: 'desktop' | 'touch';
  darkTheme?: boolean;
  onRender?: (data: unknown) => void;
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

let apLoaderPromise: Promise<boolean> | null = null;

/**
 * Загружает официальный скрипт автоматической расстановки РСЯ (`ap-loader.js`)
 * строго один раз и только после `context.js`. Безопасно обрабатывает AdBlock и сбои сети.
 */
export function loadYandexAutoPlacement(placementId: string): Promise<boolean> {
  if (typeof window === 'undefined' || !placementId) return Promise.resolve(false);
  if (apLoaderPromise) return apLoaderPromise;

  apLoaderPromise = loadYandexContextScript().then((contextLoaded) => {
    if (!contextLoaded) {
      apLoaderPromise = null;
      return false;
    }

    return new Promise<boolean>((resolve) => {
      const existing = document.querySelector<HTMLScriptElement>(`script[src="${YANDEX_AP_LOADER_SRC}"]`);
      if (existing) {
        resolve(true);
        return;
      }

      const script = document.createElement('script');
      script.src = YANDEX_AP_LOADER_SRC;
      script.async = true;
      script.crossOrigin = 'anonymous';
      script.setAttribute('data-placement-id', placementId);
      script.addEventListener('load', () => resolve(true), { once: true });
      script.addEventListener(
        'error',
        () => {
          apLoaderPromise = null;
          resolve(false);
        },
        { once: true },
      );
      document.head.appendChild(script);
    });
  });

  return apLoaderPromise;
}
