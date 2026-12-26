export type MediaKind = 'video' | 'audio' | 'image' | 'unknown';

export interface UrlAnalysis {
  valid: boolean;
  error?: string;
  url?: URL;
  sourceName: string;
  domain: string;
  mediaKind: MediaKind;
  extension: string | null;
  directDownloadable: boolean;
  status: 'direct-ready' | 'restricted-platform' | 'webpage-not-media';
  summary: string;
  nextSteps: string[];
  platformRoute?: string;
  officialExportHint?: string;
}

const VIDEO_EXTS = new Set(['mp4', 'webm', 'mov', 'm4v', 'mkv', 'ogv']);
const AUDIO_EXTS = new Set(['mp3', 'wav', 'ogg', 'm4a', 'flac', 'aac', 'opus']);
const IMAGE_EXTS = new Set(['jpg', 'jpeg', 'png', 'webp', 'avif', 'gif', 'svg', 'bmp']);

function detectExt(pathname: string): { ext: string | null; kind: MediaKind } {
  const clean = pathname.split('/').pop() ?? '';
  const match = /\.([a-zA-Z0-9]{2,5})$/.exec(clean);
  if (!match) return { ext: null, kind: 'unknown' };
  const ext = match[1].toLowerCase();
  if (VIDEO_EXTS.has(ext)) return { ext, kind: 'video' };
  if (AUDIO_EXTS.has(ext)) return { ext, kind: 'audio' };
  if (IMAGE_EXTS.has(ext)) return { ext, kind: 'image' };
  return { ext, kind: 'unknown' };
}

export function analyzeMediaUrl(rawInput: string): UrlAnalysis {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    return {
      valid: false,
      error: 'Paste a video, audio, or image URL to analyze.',
      sourceName: 'None',
      domain: '',
      mediaKind: 'unknown',
      extension: null,
      directDownloadable: false,
      status: 'webpage-not-media',
      summary: '',
      nextSteps: [],
    };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return {
      valid: false,
      error: 'Invalid URL format. Make sure it starts with https:// or http://.',
      sourceName: 'Invalid URL',
      domain: '',
      mediaKind: 'unknown',
      extension: null,
      directDownloadable: false,
      status: 'webpage-not-media',
      summary: '',
      nextSteps: [],
    };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return {
      valid: false,
      error: 'Only http:// and https:// URLs are supported.',
      sourceName: 'Unsupported protocol',
      domain: parsed.hostname,
      mediaKind: 'unknown',
      extension: null,
      directDownloadable: false,
      status: 'webpage-not-media',
      summary: '',
      nextSteps: [],
    };
  }

  const host = parsed.hostname.toLowerCase();
  const { ext, kind } = detectExt(parsed.pathname);

  // YouTube Music
  if (host === 'music.youtube.com') {
    return {
      valid: true,
      url: parsed,
      sourceName: 'YouTube Music',
      domain: host,
      mediaKind: 'audio',
      extension: null,
      directDownloadable: false,
      status: 'restricted-platform',
      summary:
        'YouTube Music streams are DRM-protected and cannot be downloaded directly from a watch URL.',
      nextSteps: [
        'Export your own uploaded tracks using Google Takeout (takeout.google.com).',
        'Drop your exported MP3/WAV/M4A file into VOID Audio Converter, Trimmer, or Compressor.',
      ],
      platformRoute: '/social/youtube-music',
      officialExportHint: 'Official export via Google Takeout',
    };
  }

  // YouTube
  if (['youtube.com', 'www.youtube.com', 'm.youtube.com', 'youtu.be'].includes(host) || host.endsWith('.youtube.com')) {
    return {
      valid: true,
      url: parsed,
      sourceName: 'YouTube',
      domain: host,
      mediaKind: 'video',
      extension: null,
      directDownloadable: false,
      status: 'restricted-platform',
      summary:
        'YouTube does not permit unauthorized third-party direct downloading. VOID does not bypass platform restrictions or DRM.',
      nextSteps: [
        'If this is your own video, download the original MP4 from YouTube Studio → Content.',
        'For full library backups, request an archive via Google Takeout.',
        'Import the exported MP4 into VOID to convert, compress, trim, extract audio, or capture thumbnails.',
      ],
      platformRoute: '/social/youtube',
      officialExportHint: 'Official export via YouTube Studio / Google Takeout',
    };
  }

  // Pinterest direct CDN vs Pin page
  if (host === 'i.pinimg.com' || host === 'v.pinimg.com' || host.endsWith('.pinimg.com')) {
    return {
      valid: true,
      url: parsed,
      sourceName: 'Pinterest Direct CDN',
      domain: host,
      mediaKind: host.startsWith('v.') ? 'video' : kind === 'unknown' ? 'image' : kind,
      extension: ext,
      directDownloadable: true,
      status: 'direct-ready',
      summary:
        'This points directly to a Pinterest CDN media asset. Only download media you own or have explicit permission to use.',
      nextSteps: [
        'Attempt a direct browser fetch below (depends on remote CORS policy).',
        'If blocked by CORS, open the direct file URL in a new tab and save it from your browser.',
      ],
      platformRoute: '/social/pinterest',
    };
  }

  if (['pinterest.com', 'www.pinterest.com', 'pin.it'].includes(host) || host.endsWith('.pinterest.com')) {
    return {
      valid: true,
      url: parsed,
      sourceName: 'Pinterest Page',
      domain: host,
      mediaKind: 'image',
      extension: null,
      directDownloadable: false,
      status: 'restricted-platform',
      summary:
        'This is a Pinterest webpage URL, not a direct image or video file. Webpage scraping is not performed.',
      nextSteps: [
        'If you own or have permission to save this Pin, use Pinterest’s built-in "Download image" menu option.',
        'Or supply a permitted direct media file URL (for example ending in .jpg, .png, .webp, or .mp4).',
        'Then crop, resize, or convert the saved file locally in VOID.',
      ],
      platformRoute: '/social/pinterest',
      officialExportHint: 'Pinterest built-in Save / Download or Data Request',
    };
  }

  // Instagram
  if (['instagram.com', 'www.instagram.com', 'instagr.am'].includes(host) || host.endsWith('.instagram.com')) {
    return {
      valid: true,
      url: parsed,
      sourceName: 'Instagram',
      domain: host,
      mediaKind: parsed.pathname.includes('/reel') ? 'video' : 'unknown',
      extension: null,
      directDownloadable: false,
      status: 'restricted-platform',
      summary:
        'Instagram restricts automated direct downloading of posts, Reels, and Stories. VOID never requests passwords or session cookies.',
      nextSteps: [
        'Export your own media via Instagram → Settings → Accounts Center → Download your information.',
        'Drop your downloaded photos or Reels into VOID to crop (4:5 / 9:16), trim, or compress locally.',
      ],
      platformRoute: '/social/instagram',
      officialExportHint: 'Official export via Instagram Accounts Center',
    };
  }

  // Facebook
  if (['facebook.com', 'www.facebook.com', 'm.facebook.com', 'fb.watch'].includes(host) || host.endsWith('.facebook.com')) {
    return {
      valid: true,
      url: parsed,
      sourceName: 'Facebook',
      domain: host,
      mediaKind: 'video',
      extension: null,
      directDownloadable: false,
      status: 'restricted-platform',
      summary:
        'Facebook does not allow unauthorized third-party media extraction from post or watch URLs.',
      nextSteps: [
        'Download your own photos and videos via Facebook → Settings → Download your information.',
        'Process your exported MP4 or image files privately inside VOID.',
      ],
      platformRoute: '/social/facebook',
      officialExportHint: 'Official export via Facebook Data Archive',
    };
  }

  // Direct downloadable media file
  if (kind !== 'unknown' && ext) {
    return {
      valid: true,
      url: parsed,
      sourceName: 'Direct Media URL',
      domain: host,
      mediaKind: kind,
      extension: ext,
      directDownloadable: true,
      status: 'direct-ready',
      summary: `Direct ${kind} file (.${ext.toUpperCase()}) detected on ${host}. You can attempt to download it directly in your browser if permitted.`,
      nextSteps: [
        'Click "Download file" to fetch it straight from the source host.',
        'CORS headers on the remote host may block in-browser reads — if so, open it directly in a new tab.',
      ],
    };
  }

  // Unknown webpage
  return {
    valid: true,
    url: parsed,
    sourceName: host,
    domain: host,
    mediaKind: 'unknown',
    extension: ext,
    directDownloadable: false,
    status: 'webpage-not-media',
    summary:
      'This URL does not appear to end in a direct media file extension (.mp4, .webm, .mov, .mp3, .wav, .jpg, .png, .webp).',
    nextSteps: [
      'Check that the link points directly to a permitted media file, not an HTML webpage.',
      'You can still click "Try fetch anyway" to inspect the server Content-Type header, or select a local file from your device.',
    ],
  };
}
