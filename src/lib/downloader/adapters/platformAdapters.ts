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
    let subtype = 'Video Watch URL';
    if (p.startsWith('/shorts/')) subtype = 'YouTube Shorts';
    else if (p.startsWith('/live/')) subtype = 'YouTube Live';
    else if (p.startsWith('/@') || p.startsWith('/channel/') || p.startsWith('/c/')) subtype = 'YouTube Channel';
    else if (p.startsWith('/playlist') || url.searchParams.has('list')) subtype = 'YouTube Playlist';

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
    return makeRestrictedCapabilities(
      'YouTube prohibits unauthorized stream extraction. Only official exports and user-owned files are supported.',
    );
  },

  async analyze(detection: SourceDetection): Promise<AnalysisResult> {
    return {
      detection,
      capabilities: this.getCapabilities(detection),
      status: 'restricted',
      title: `YouTube · ${detection.subtype}`,
      summary:
        'Direct downloading of YouTube streams (including 4K/1080p variants) is not supported without unauthorized extraction or DRM bypass. VOID never displays fake quality options.',
      formats: [],
      nextSteps: [
        'For videos you own: open YouTube Studio → Content → Options → Download original MP4.',
        'For full library backups: request your archive at Google Takeout (takeout.google.com).',
        'Drop your exported MP4 into VOID to convert, compress, trim, extract audio, or capture thumbnails at original resolution.',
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
      subtype: isPlaylist ? 'Music Playlist' : 'Music Track URL',
      domain: url.hostname.toLowerCase(),
      mediaKind: 'audio',
      extension: null,
    };
  },

  getCapabilities(): AdapterCapabilities {
    return makeRestrictedCapabilities(
      'YouTube Music streams are DRM-protected. Official Google Takeout exports and local audio files are supported.',
    );
  },

  async analyze(detection: SourceDetection): Promise<AnalysisResult> {
    return {
      detection,
      capabilities: this.getCapabilities(detection),
      status: 'restricted',
      title: `YouTube Music · ${detection.subtype}`,
      summary:
        'YouTube Music page URLs are protected streaming endpoints, not direct downloadable audio files.',
      formats: [],
      nextSteps: [
        'Export your own uploaded tracks via Google Takeout (takeout.google.com).',
        'Open exported audio files in VOID Audio Converter, Trimmer, or Compressor with lossless WAV preservation.',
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
      sourceName: isCdn ? 'Pinterest Direct CDN' : 'Pinterest',
      subtype: isCdn ? (h.startsWith('v.') ? 'Direct Video Asset' : 'Direct Image Asset') : 'Pin Webpage URL',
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
        note: 'Direct Pinterest CDN asset. Preserves original resolution and quality when permitted and CORS-accessible.',
      };
    }
    return makeRestrictedCapabilities(
      'Pinterest pin pages are HTML webpages. Use Pinterest’s built-in Download option or supply a permitted direct CDN asset URL.',
    );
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
        summary:
          'This points to a Pinterest HTML webpage rather than a direct image or video file. VOID does not scrape protected pin pages.',
        formats: [],
        nextSteps: [
          'For Pins you own or have permission to save, use Pinterest’s built-in Download image option.',
          'If you have the permitted direct CDN media URL (i.pinimg.com / v.pinimg.com), paste it here to preserve original resolution.',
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
        summary:
          'Pinterest CDN blocked browser metadata inspection via CORS. Open the direct CDN URL in a new tab to save the original image/video.',
        formats: [fmt],
        nextSteps: [
          'Click "Open direct URL" to save the original asset directly through your browser.',
        ],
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
        summary: `Pinterest CDN returned HTTP ${probe.httpStatus || 'error'}.`,
        formats: [],
        nextSteps: ['Check whether the asset URL is still valid and publicly accessible.'],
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
      summary: 'Direct Pinterest CDN media verified. Original resolution and format preserved.',
      formats: [fmt],
      nextSteps: ['Click "Download original" to save the untouched file.'],
      platformRoute: '/social/pinterest',
      probe,
      previewUrl: fmt.url,
      analyzedAt: Date.now(),
    };
  },
};

export const InstagramAdapter: ProviderAdapter = {
  id: 'instagram',
  name: 'Instagram',

  matches(url: URL): boolean {
    const h = url.hostname.toLowerCase();
    return h === 'instagram.com' || h.endsWith('.instagram.com') || h === 'instagr.am';
  },

  detect(url: URL): SourceDetection {
    const p = url.pathname.toLowerCase();
    let subtype = 'Post URL';
    if (p.includes('/reel')) subtype = 'Reel URL';
    else if (p.includes('/stories/')) subtype = 'Story URL';

    return {
      valid: true,
      url,
      providerId: 'instagram',
      sourceName: 'Instagram',
      subtype,
      domain: url.hostname.toLowerCase(),
      mediaKind: p.includes('/reel') ? 'video' : 'unknown',
      extension: null,
    };
  },

  getCapabilities(): AdapterCapabilities {
    return makeRestrictedCapabilities(
      'Instagram restricts unauthorized extraction. Official Accounts Center exports and local files are supported.',
    );
  },

  async analyze(detection: SourceDetection): Promise<AnalysisResult> {
    return {
      detection,
      capabilities: this.getCapabilities(detection),
      status: 'restricted',
      title: `Instagram · ${detection.subtype}`,
      summary:
        'Instagram does not permit direct extraction of posts, Reels, or Stories. VOID never requests login credentials or session cookies.',
      formats: [],
      nextSteps: [
        'Export your own media via Instagram → Settings → Accounts Center → Download your information.',
        'Drop exported files into VOID to crop (1:1, 4:5, 9:16), trim, or compress locally.',
      ],
      platformRoute: '/social/instagram',
      analyzedAt: Date.now(),
    };
  },
};

export const FacebookAdapter: ProviderAdapter = {
  id: 'facebook',
  name: 'Facebook',

  matches(url: URL): boolean {
    const h = url.hostname.toLowerCase();
    return h === 'facebook.com' || h.endsWith('.facebook.com') || h === 'fb.watch';
  },

  detect(url: URL): SourceDetection {
    const p = url.pathname.toLowerCase();
    const isReel = p.includes('/reel');
    const isVideo = url.hostname.toLowerCase() === 'fb.watch' || p.includes('/watch') || p.includes('/videos');
    return {
      valid: true,
      url,
      providerId: 'facebook',
      sourceName: 'Facebook',
      subtype: isReel ? 'Reel URL' : isVideo ? 'Video URL' : 'Post URL',
      domain: url.hostname.toLowerCase(),
      mediaKind: isReel || isVideo ? 'video' : 'unknown',
      extension: null,
    };
  },

  getCapabilities(): AdapterCapabilities {
    return makeRestrictedCapabilities(
      'Facebook restricts automated extraction. Official data archive exports and local files are supported.',
    );
  },

  async analyze(detection: SourceDetection): Promise<AnalysisResult> {
    return {
      detection,
      capabilities: this.getCapabilities(detection),
      status: 'restricted',
      title: `Facebook · ${detection.subtype}`,
      summary:
        'Facebook does not allow unauthorized direct media extraction from post or watch URLs.',
      formats: [],
      nextSteps: [
        'Download your own photos and videos via Facebook → Settings → Download your information.',
        'Process your exported MP4 or image files locally in VOID.',
      ],
      platformRoute: '/social/facebook',
      analyzedAt: Date.now(),
    };
  },
};
