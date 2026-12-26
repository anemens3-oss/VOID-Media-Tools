export interface PlatformInfo {
  id: 'youtube' | 'youtube-music' | 'pinterest' | 'instagram' | 'facebook';
  name: string;
  route: string;
  statusLabel: string;
  shortSummary: string;
  headline: string;
  overview: string;
  officialExportTitle: string;
  officialExportSteps: string[];
  supportedWorkflows: string[];
  limitations: string[];
  recommendedTools: string[];
}

export const PLATFORMS: PlatformInfo[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    route: '/social/youtube',
    statusLabel: 'Export & Local Tools',
    shortSummary: 'Process videos you own or exported through YouTube Studio or Google Takeout.',
    headline: 'YouTube media, handled cleanly.',
    overview:
      'YouTube prohibits unauthorized third-party downloading of streamed content. VOID never bypasses DRM or asks for cookies. Instead, bring files you own or have officially exported from YouTube Studio to convert, trim, extract audio, or generate thumbnails locally.',
    officialExportTitle: 'How to export your own YouTube videos',
    officialExportSteps: [
      'Open YouTube Studio and navigate to the Content tab.',
      'Hover over any video you uploaded, open the Options menu (three dots), and select Download.',
      'For full library backups, request an archive through Google Takeout (takeout.google.com).',
      'Drop the exported MP4 file directly into any VOID Video, Audio, or Thumbnail tool.',
    ],
    supportedWorkflows: [
      'Convert exported YouTube videos to WebM, MOV, or compressed MP4.',
      'Extract crisp MP3 or WAV audio tracks from your own recordings.',
      'Capture 16:9 high-resolution thumbnail frames from local video files.',
      'Create short animated GIF previews from key video moments.',
      'Inspect resolution, bitrate, codec, and duration metadata.',
    ],
    limitations: [
      'Direct downloading from youtube.com or youtu.be watch URLs is not supported.',
      'No DRM circumvention, private video access, or session cookie collection.',
      'We do not proxy or scrape YouTube streams on external servers.',
    ],
    recommendedTools: ['video-compressor', 'audio-extractor', 'thumbnail-extractor', 'video-to-gif'],
  },
  {
    id: 'youtube-music',
    name: 'YouTube Music',
    route: '/social/youtube-music',
    statusLabel: 'User Files Only',
    shortSummary: 'Convert, trim, and inspect audio files you own or officially uploaded.',
    headline: 'YouTube Music workflows.',
    overview:
      'Streaming audio on YouTube Music is protected by platform licensing and DRM. VOID does not rip or decrypt streamed tracks. If you have your own original music, podcasts, or official library exports, VOID converts, compresses, trims, and inspects them privately in your browser.',
    officialExportTitle: 'How to retrieve your own uploaded music',
    officialExportSteps: [
      'Visit Google Takeout (takeout.google.com) and select YouTube and YouTube Music.',
      'Export your uploaded audio library archive.',
      'Extract the downloaded files locally on your device.',
      'Use VOID Audio Tools to convert, trim, normalize, or inspect metadata.',
    ],
    supportedWorkflows: [
      'Convert original audio files between MP3, WAV, OGG, and M4A.',
      'Trim intros, outros, and podcast highlights with visual waveform handles.',
      'Compress large WAV masters into lightweight MP3 or OGG files.',
      'Inspect ID3 tags, sample rate, bitrate, and channel layout.',
    ],
    limitations: [
      'Direct audio extraction from music.youtube.com links is not supported.',
      'Protected or subscription-only streams cannot be downloaded or converted.',
      'Never enter your Google password or cookies on third-party downloaders.',
    ],
    recommendedTools: ['audio-converter', 'audio-trimmer', 'audio-compressor', 'audio-metadata'],
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    route: '/social/pinterest',
    statusLabel: 'Direct Permitted & Local',
    shortSummary: 'Resize, crop, convert, or optimize images you own or have permission to save.',
    headline: 'Pinterest visual workflows.',
    overview:
      'Pinterest pin pages are protected web views rather than raw downloadable media endpoints. For images you own, created, or have explicit permission to download, use Pinterest’s built-in image save option or a permitted direct media URL, then refine resolution and compression locally.',
    officialExportTitle: 'Official export & download options',
    officialExportSteps: [
      'Open your own Pin in Pinterest and use the three-dots menu to select Download image when enabled.',
      'For full account backups, use Pinterest Settings → Privacy and Data to request your data archive.',
      'Drop saved images into VOID Image Tools to resize, crop to 2:3 vertical ratios, or convert to WebP.',
    ],
    supportedWorkflows: [
      'Convert saved PNG, JPG, and WebP images to modern formats including AVIF (when browser supports it).',
      'Crop images cleanly to Pinterest-friendly aspect ratios (2:3, 4:5, 1:1, 9:16).',
      'Compress visual assets for fast web loading without losing sharpness.',
      'Download permitted direct image URLs hosted with CORS enabled.',
    ],
    limitations: [
      'Automated scraping of Pinterest boards, pin pages, or private collections is not supported.',
      'Shortlinks (pin.it) cannot be expanded or scraped directly by the browser.',
    ],
    recommendedTools: ['image-cropper', 'image-resizer', 'image-compressor', 'image-converter'],
  },
  {
    id: 'instagram',
    name: 'Instagram',
    route: '/social/instagram',
    statusLabel: 'Archive & Creator Prep',
    shortSummary: 'Prepare Reels, posts, and carousels — or process your official data archive.',
    headline: 'Instagram creator toolkit.',
    overview:
      'Instagram does not permit unauthorized extraction of Reels, Stories, or private media. Creators can prepare aspect-perfect visuals locally before posting, or download their official Instagram media archive and convert, trim, or compress those files right here.',
    officialExportTitle: 'How to export your own Instagram media',
    officialExportSteps: [
      'Open Instagram → Settings → Accounts Center → Your information and permissions.',
      'Select Download your information and choose Posts, Reels, or Stories.',
      'Download the archive once prepared and extract the photos or videos locally.',
      'Process your exported files privately inside VOID.',
    ],
    supportedWorkflows: [
      'Crop photos precisely to 1:1 square, 4:5 portrait, or 9:16 vertical Story dimensions.',
      'Compress high-bitrate video files so they upload cleanly without harsh re-encoding.',
      'Trim vertical clips to exact durations and extract audio tracks.',
      'Strip unnecessary file bulk and convert assets between PNG, JPG, and WebP.',
    ],
    limitations: [
      'Direct downloading from instagram.com post, Reel, or Story URLs is not supported.',
      'Private accounts, login walls, and expiring Stories are never bypassed.',
      'VOID never asks for your Instagram credentials or session cookies.',
    ],
    recommendedTools: ['image-cropper', 'video-trimmer', 'video-compressor', 'image-resizer'],
  },
  {
    id: 'facebook',
    name: 'Facebook',
    route: '/social/facebook',
    statusLabel: 'Archive & Local Tools',
    shortSummary: 'Process your own uploaded videos and photos exported from Facebook.',
    headline: 'Facebook media, processed locally.',
    overview:
      'Facebook restricts third-party scraping and automated video extraction. When you need to convert, compress, or archive videos and photos you uploaded, use Facebook’s official download tools and process those files directly in your browser.',
    officialExportTitle: 'How to download your own Facebook media',
    officialExportSteps: [
      'Open Facebook → Settings & Privacy → Settings → Your Facebook Information.',
      'Choose Download your information and select Photos and Videos.',
      'Choose your date range and media quality, then download your ZIP archive.',
      'Open any exported file inside VOID to convert, compress, trim, or inspect metadata.',
    ],
    supportedWorkflows: [
      'Convert archived Facebook videos to lightweight MP4 or WebM.',
      'Extract audio tracks from recorded live videos or personal clips.',
      'Capture crisp thumbnail frames from videos for previews or documentation.',
      'Resize and compress photo albums without uploading them to another server.',
    ],
    limitations: [
      'Direct downloading from facebook.com or fb.watch URLs is not supported.',
      'Private group media, friend-only posts, and login-gated content are strictly out of scope.',
    ],
    recommendedTools: ['video-converter', 'video-compressor', 'audio-extractor', 'image-compressor'],
  },
];
