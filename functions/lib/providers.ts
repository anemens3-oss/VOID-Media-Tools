export type BackendProviderId = 'youtube' | 'youtube-music' | 'pinterest' | 'direct';

export interface BackendProviderMatch {
  providerId: BackendProviderId;
  sourceName: string;
  subtype: string;
  restricted: boolean;
  reason?: string;
  platformRoute?: string;
}

export function classifyUrl(url: URL): BackendProviderMatch {
  const host = url.hostname.toLowerCase();
  const path = url.pathname.toLowerCase();

  if (host === 'music.youtube.com') {
    return {
      providerId: 'youtube-music',
      sourceName: 'YouTube Music',
      subtype: path.includes('/playlist') ? 'Плейлист' : 'Трек',
      restricted: true,
      reason: 'Для анализа YouTube Music требуется backend с yt-dlp.',
      platformRoute: '/social/youtube-music',
    };
  }

  if (
    ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(host) ||
    host.endsWith('.youtube.com')
  ) {
    let subtype = 'Видео';
    if (path.startsWith('/shorts/')) subtype = 'Shorts';
    else if (path.startsWith('/live/')) subtype = 'Трансляция';
    else if (path.startsWith('/@') || path.startsWith('/channel/') || path.startsWith('/c/')) subtype = 'Канал';
    else if (path.startsWith('/playlist') || url.searchParams.has('list')) subtype = 'Плейлист';
    return {
      providerId: 'youtube',
      sourceName: 'YouTube',
      subtype,
      restricted: true,
      reason: 'Для анализа YouTube требуется backend с yt-dlp.',
      platformRoute: '/social/youtube',
    };
  }

  if (host === 'i.pinimg.com' || host === 'v.pinimg.com' || host.endsWith('.pinimg.com')) {
    return {
      providerId: 'pinterest',
      sourceName: 'Pinterest CDN',
      subtype: host.startsWith('v.') ? 'Видео' : 'Изображение',
      restricted: false,
      platformRoute: '/social/pinterest',
    };
  }

  if (host === 'pinterest.com' || host.endsWith('.pinterest.com') || host === 'pin.it') {
    return {
      providerId: 'pinterest',
      sourceName: 'Pinterest',
      subtype: 'Пин',
      restricted: true,
      reason: 'Страницы пинов Pinterest анализируются через backend с yt-dlp либо по прямой ссылке CDN.',
      platformRoute: '/social/pinterest',
    };
  }

  return {
    providerId: 'direct',
    sourceName: 'Прямая ссылка',
    subtype: 'Медиафайл',
    restricted: false,
  };
}
