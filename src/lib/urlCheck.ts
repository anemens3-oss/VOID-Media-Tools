export interface RestrictedPlatformMatch {
  id: 'youtube' | 'youtube-music' | 'instagram' | 'facebook' | 'pinterest';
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
      reason:
        'YouTube Music streams are protected by platform access controls and DRM. VOID does not bypass restrictions or extract audio directly from YouTube Music URLs.',
    },
  },
  {
    hosts: ['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'],
    match: {
      id: 'youtube',
      name: 'YouTube',
      route: '/social/youtube',
      reason:
        'YouTube does not permit unauthorized third-party direct video downloading. Export your own videos via YouTube Studio or Google Takeout, then process them locally in VOID.',
    },
  },
  {
    hosts: ['instagram.com', 'www.instagram.com', 'instagr.am'],
    match: {
      id: 'instagram',
      name: 'Instagram',
      route: '/social/instagram',
      reason:
        'Instagram restricts automated direct downloading of posts, Reels, and Stories. Download your own archive via Instagram Account Center, then edit or convert those files here.',
    },
  },
  {
    hosts: ['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.watch'],
    match: {
      id: 'facebook',
      name: 'Facebook',
      route: '/social/facebook',
      reason:
        'Facebook does not allow unauthorized scraping or direct media extraction. Use Facebook’s official "Download Your Information" export for media you own.',
    },
  },
  {
    hosts: ['pinterest.com', 'www.pinterest.com', 'pin.it'],
    match: {
      id: 'pinterest',
      name: 'Pinterest',
      route: '/social/pinterest',
      reason:
        'Pinterest pin pages are HTML webpages, not direct media files. If you own or have permission to use an image, save it directly via Pinterest or supply its permitted direct CDN file URL.',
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
