export interface RestrictedPlatformMatch {
  id: 'youtube' | 'youtube-music' | 'pinterest';
  name: string;
  route: string;
  reason: string;
}

const RESTRICTED_PATTERNS: Array<{
  hosts: string[];
  match: RestrictedPlatformMatch;
}> = [
  {
    hosts: ['music.youtube.com'],
    match: {
      id: 'youtube-music',
      name: 'YouTube Music',
      route: '/social/youtube-music',
      reason: 'Для анализа YouTube Music требуется запущенный backend с yt-dlp.',
    },
  },
  {
    hosts: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'],
    match: {
      id: 'youtube',
      name: 'YouTube',
      route: '/social/youtube',
      reason: 'Для анализа YouTube требуется запущенный backend с yt-dlp.',
    },
  },
  {
    hosts: ['pinterest.com', 'www.pinterest.com', 'pin.it'],
    match: {
      id: 'pinterest',
      name: 'Pinterest',
      route: '/social/pinterest',
      reason: 'Для анализа страниц пинов Pinterest требуется backend с yt-dlp или прямая ссылка CDN.',
    },
  },
];

export function checkUrlSafety(rawUrl: string): {
  valid: boolean;
  url?: URL;
  error?: string;
  restricted?: RestrictedPlatformMatch;
} {
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return { valid: false, error: 'Please enter a direct media URL.' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Invalid URL format. Include https:// and point to a direct media file.',
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      error: 'Only http:// and https:// URLs are supported.',
    };
  }

  const host = parsed.hostname.toLowerCase();
  for (const entry of RESTRICTED_PATTERNS) {
    if (entry.hosts.some((h) => host === h || host.endsWith(`.${h}`))) {
      return {
        valid: false,
        url: parsed,
        restricted: entry.match,
      };
    }
  }

  return { valid: true, url: parsed };
}

export function extractFilenameFromUrl(url: URL, fallbackExt: string): string {
  const parts = url.pathname.split('/').filter(Boolean);
  const last = parts[parts.length - 1] ?? '';
  const decoded = (() => {
    try {
      return decodeURIComponent(last);
    } catch {
      return last;
    }
  })();

  if (decoded && decoded.includes('.') && decoded.length <= 100) {
    return decoded;
  }
  return `void-download.${fallbackExt}`;
}
