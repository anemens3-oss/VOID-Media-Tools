import {
  buildDirectFormatOption,
  detectExtensionAndKind,
  probeDirectUrl,
} from './directMediaAdapter';
import type {
  AdapterCapabilities,
  AnalysisResult,
  ProviderAdapter,
  SourceDetection,
} from '../types';

function makeRestrictedCapabilities(note: string): AdapterCapabilities {
  return {
    directDownload: false,
    supportsQualitySelection: false,
    supportsOriginalPreservation: true,
    requiresOfficialExport: true,
    neverCollectsCookies: true,
    note,
  };
}

export const YouTubeAdapter: ProviderAdapter = {
  id: 'youtube',
  name: 'YouTube',

  matches(url: URL): boolean {
    const h = url.hostname.toLowerCase();
    return ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(h) || (h.endsWith('.youtube.com') && h !== 'music.youtube.com');
  },

  detect(url: URL): SourceDetection {
    const p = url.pathname.toLowerCase();
    let subtype = 'Видео';
    if (p.startsWith('/shorts/')) subtype = 'Shorts';
    else if (p.startsWith('/live/')) subtype = 'Трансляция';
    else if (p.startsWith('/@') || p.startsWith('/channel/') || p.startsWith('/c/')) subtype = 'Канал';
    else if (p.startsWith('/playlist') || url.searchParams.has('list')) subtype = 'Плейлист';

    return {
      valid: true,
      url,
      providerId: 'youtube',
      sourceName: 'YouTube',
      subtype,
      domain: url.hostname.toLowerCase(),
      mediaKind: 'video',
      extension: null,
    };
  },

  getCapabilities(): AdapterCapabilities {
    return makeRestrictedCapabilities('Для анализа и скачивания YouTube требуется запущенный backend с yt-dlp.');
  },

  async analyze(detection: SourceDetection): Promise<AnalysisResult> {
    return {
      detection,
      capabilities: this.getCapabilities(detection),
      status: 'restricted',
      title: `YouTube · ${detection.subtype}`,
      summary: 'Сервер анализа (yt-dlp) сейчас не подключён. Запустите backend и укажите VITE_BACKEND_URL.',
      formats: [],
      nextSteps: [
        'Запустите локальный FastAPI backend (backend/main.py) с yt-dlp и FFmpeg.',
        'Или выберите готовый видеофайл на вашем устройстве для локальной обработки в VOID.',
      ],
      platformRoute: '/social/youtube',
      analyzedAt: Date.now(),
    };
  },
};

export const YouTubeMusicAdapter: ProviderAdapter = {
  id: 'youtube-music',
  name: 'YouTube Music',

  matches(url: URL): boolean {
    return url.hostname.toLowerCase() === 'music.youtube.com';
  },

  detect(url: URL): SourceDetection {
    const isPlaylist = url.pathname.includes('/playlist') || url.searchParams.has('list');
    return {
      valid: true,
      url,
      providerId: 'youtube-music',
      sourceName: 'YouTube Music',
      subtype: isPlaylist ? 'Плейлист' : 'Трек',
      domain: url.hostname.toLowerCase(),
      mediaKind: 'audio',
      extension: null,
    };
  },

  getCapabilities(): AdapterCapabilities {
    return makeRestrictedCapabilities('Для анализа и скачивания YouTube Music требуется запущенный backend с yt-dlp.');
  },

  async analyze(detection: SourceDetection): Promise<AnalysisResult> {
    return {
      detection,
      capabilities: this.getCapabilities(detection),
      status: 'restricted',
      title: `YouTube Music · ${detection.subtype}`,
      summary: 'Сервер анализа (yt-dlp) сейчас не подключён. Запустите backend и укажите VITE_BACKEND_URL.',
      formats: [],
      nextSteps: [
        'Запустите локальный FastAPI backend (backend/main.py) с yt-dlp и FFmpeg.',
        'Или импортируйте собственный аудиофайл для конвертации и обрезки.',
      ],
      platformRoute: '/social/youtube-music',
      analyzedAt: Date.now(),
    };
  },
};

export const PinterestAdapter: ProviderAdapter = {
  id: 'pinterest',
  name: 'Pinterest',

  matches(url: URL): boolean {
    const h = url.hostname.toLowerCase();
    return h === 'pinterest.com' || h.endsWith('.pinterest.com') || h === 'pin.it' || h === 'i.pinimg.com' || h === 'v.pinimg.com' || h.endsWith('.pinimg.com');
  },

  detect(url: URL): SourceDetection {
    const h = url.hostname.toLowerCase();
    const isCdn = h === 'i.pinimg.com' || h === 'v.pinimg.com' || h.endsWith('.pinimg.com');
    const { ext, kind } = detectExtensionAndKind(url.pathname);
    return {
      valid: true,
      url,
      providerId: 'pinterest',
      sourceName: isCdn ? 'Pinterest CDN' : 'Pinterest',
      subtype: isCdn ? (h.startsWith('v.') ? 'Видео' : 'Изображение') : 'Пин',
      domain: h,
      mediaKind: isCdn ? (h.startsWith('v.') ? 'video' : kind === 'unknown' ? 'image' : kind) : 'image',
      extension: ext,
    };
  },

  getCapabilities(detection: SourceDetection): AdapterCapabilities {
    if (detection.domain.endsWith('pinimg.com')) {
      return {
        directDownload: true,
        supportsQualitySelection: false,
        supportsOriginalPreservation: true,
        requiresOfficialExport: false,
        neverCollectsCookies: true,
        note: 'Прямой ресурс Pinterest CDN с сохранением оригинального разрешения.',
      };
    }
    return makeRestrictedCapabilities('Для анализа страниц пинов Pinterest требуется запущенный backend с yt-dlp или прямая ссылка CDN.');
  },

  async analyze(detection: SourceDetection, signal?: AbortSignal): Promise<AnalysisResult> {
    const url = detection.url!;
    const capabilities = this.getCapabilities(detection);

    if (!detection.domain.endsWith('pinimg.com')) {
      return {
        detection,
        capabilities,
        status: 'restricted',
        title: `Pinterest · ${detection.subtype}`,
        summary: 'Эта страница требует серверного анализа через yt-dlp либо прямой ссылки на файл (i.pinimg.com / v.pinimg.com).',
        formats: [],
        nextSteps: [
          'Убедитесь, что backend с yt-dlp запущен.',
          'Либо вставьте прямую ссылку на оригинальный файл изображения или видео Pinterest CDN.',
        ],
        platformRoute: '/social/pinterest',
        analyzedAt: Date.now(),
      };
    }

    const { probe, ok, contentDisposition } = await probeDirectUrl(url, signal);
    const fmt = buildDirectFormatOption(url, detection, probe, contentDisposition);

    if (probe.corsBlocked) {
      return {
        detection,
        capabilities,
        status: 'cors-blocked',
        title: fmt.fileName,
        summary: 'Сервер Pinterest CDN ограничил прямое чтение заголовков в браузере (CORS). Откройте оригинал напрямую.',
        formats: [fmt],
        nextSteps: ['Нажмите «Открыть оригинал», чтобы сохранить файл напрямую через браузер.'],
        platformRoute: '/social/pinterest',
        probe,
        analyzedAt: Date.now(),
      };
    }

    if (!ok) {
      return {
        detection,
        capabilities: { ...capabilities, directDownload: false },
        status: 'error',
        title: fmt.fileName,
        summary: `Pinterest CDN вернул HTTP ${probe.httpStatus || 'ошибка'}.`,
        formats: [],
        nextSteps: ['Проверьте, что ссылка всё ещё доступна.'],
        platformRoute: '/social/pinterest',
        probe,
        analyzedAt: Date.now(),
      };
    }

    return {
      detection,
      capabilities,
      status: 'ready',
      title: fmt.fileName,
      summary: 'Оригинальный файл Pinterest CDN проверен и готов к скачиванию.',
      formats: [fmt],
      nextSteps: ['Нажмите «Скачать».'],
      platformRoute: '/social/pinterest',
      probe,
      previewUrl: fmt.url,
      analyzedAt: Date.now(),
    };
  },
};
