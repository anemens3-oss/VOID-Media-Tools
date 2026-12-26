export type ToolCategory = 'video' | 'audio' | 'images';

export interface ToolDefinition {
  id: string;
  name: string;
  shortName: string;
  category: ToolCategory;
  route: string;
  description: string;
  formats: string[];
  flowLabel: string;
  local?: boolean;
  badge: string;
  popular?: boolean;
  icon:
    | 'download'
    | 'repeat'
    | 'minimize'
    | 'film'
    | 'scissors'
    | 'info'
    | 'music'
    | 'audio-lines'
    | 'image'
    | 'crop'
    | 'maximize'
    | 'frame';
  keywords: string[];
}

export const TOOLS: ToolDefinition[] = [
  // VIDEO
  {
    id: 'video-converter',
    name: 'Video Converter',
    shortName: 'Convert',
    category: 'video',
    route: '/video/converter',
    description: 'Convert MP4 and other video files into WebM, MOV, or MKV.',
    formats: ['MP4', 'WebM', 'MOV', 'MKV'],
    flowLabel: 'MP4 → WebM / MOV / MKV',
    local: true,
    badge: 'Local',
    popular: true,
    icon: 'repeat',
    keywords: ['convert', 'mp4', 'webm', 'mov', 'mkv', 'transcode', 'format', 'video'],
  },
  {
    id: 'video-compressor',
    name: 'Video Compressor',
    shortName: 'Compress',
    category: 'video',
    route: '/video/compressor',
    description: 'Reduce video file size by lowering quality or resolution.',
    formats: ['MP4', 'WebM'],
    flowLabel: 'Video → Smaller MP4 / WebM',
    local: true,
    badge: 'Local',
    popular: true,
    icon: 'minimize',
    keywords: ['compress', 'shrink', 'size', 'smaller', 'bitrate', 'quality', 'video'],
  },
  {
    id: 'video-to-gif',
    name: 'Video to GIF',
    shortName: 'To GIF',
    category: 'video',
    route: '/video/to-gif',
    description: 'Turn a short video clip into a looping animated GIF.',
    formats: ['GIF'],
    flowLabel: 'Video → GIF',
    local: true,
    badge: 'Local',
    popular: true,
    icon: 'film',
    keywords: ['gif', 'animate', 'clip', 'loop', 'video'],
  },
  {
    id: 'video-trimmer',
    name: 'Video Trimmer',
    shortName: 'Trim',
    category: 'video',
    route: '/video/trimmer',
    description: 'Cut a video clip by picking start and end timestamps.',
    formats: ['MP4', 'WebM', 'MOV'],
    flowLabel: 'Video → Trimmed clip',
    local: true,
    badge: 'Local',
    popular: false,
    icon: 'scissors',
    keywords: ['trim', 'cut', 'clip', 'split', 'segment', 'video'],
  },
  {
    id: 'video-metadata',
    name: 'Video Metadata',
    shortName: 'Metadata',
    category: 'video',
    route: '/video/metadata',
    description: 'Inspect resolution, duration, bitrate, container, and codec.',
    formats: ['MP4', 'WebM', 'MOV', 'MKV'],
    flowLabel: 'File → Technical specs',
    local: true,
    badge: 'Local',
    popular: false,
    icon: 'info',
    keywords: ['metadata', 'info', 'inspect', 'resolution', 'codec', 'bitrate', 'duration', 'video'],
  },
  {
    id: 'video-downloader',
    name: 'Import Media URL',
    shortName: 'Import URL',
    category: 'video',
    route: '/import',
    description: 'Analyze a media URL and download direct permitted files.',
    formats: ['MP4', 'WebM', 'MP3', 'JPG'],
    flowLabel: 'Direct URL → File',
    local: false,
    badge: 'Direct URL',
    popular: true,
    icon: 'download',
    keywords: ['download', 'import', 'url', 'link', 'fetch', 'direct', 'video', 'youtube', 'pinterest'],
  },

  // AUDIO
  {
    id: 'audio-converter',
    name: 'Audio Converter',
    shortName: 'Convert',
    category: 'audio',
    route: '/audio/converter',
    description: 'Change audio files into MP3, WAV, OGG, or M4A.',
    formats: ['MP3', 'WAV', 'OGG', 'M4A'],
    flowLabel: 'Audio → MP3 / WAV / OGG',
    local: true,
    badge: 'Local',
    popular: true,
    icon: 'repeat',
    keywords: ['audio', 'convert', 'mp3', 'wav', 'ogg', 'm4a', 'sound', 'music'],
  },
  {
    id: 'audio-extractor',
    name: 'Audio Extractor',
    shortName: 'Extract',
    category: 'audio',
    route: '/audio/extractor',
    description: 'Save the audio track from a video file as MP3 or WAV.',
    formats: ['MP3', 'WAV'],
    flowLabel: 'Video → MP3 / WAV',
    local: true,
    badge: 'Local',
    popular: true,
    icon: 'audio-lines',
    keywords: ['extract', 'audio', 'video to mp3', 'strip', 'soundtrack', 'music'],
  },
  {
    id: 'audio-compressor',
    name: 'Audio Compressor',
    shortName: 'Compress',
    category: 'audio',
    route: '/audio/compressor',
    description: 'Shrink audio size with bitrate, mono, and loudness controls.',
    formats: ['MP3'],
    flowLabel: 'Audio → Smaller MP3',
    local: true,
    badge: 'Local',
    popular: false,
    icon: 'minimize',
    keywords: ['compress', 'audio', 'smaller', 'bitrate', 'normalize', 'podcast'],
  },
  {
    id: 'audio-trimmer',
    name: 'Audio Trimmer',
    shortName: 'Trim',
    category: 'audio',
    route: '/audio/trimmer',
    description: 'Cut audio on a waveform with optional fade-in and fade-out.',
    formats: ['MP3', 'WAV'],
    flowLabel: 'Audio → Trimmed clip',
    local: true,
    badge: 'Local',
    popular: false,
    icon: 'scissors',
    keywords: ['trim', 'cut', 'waveform', 'fade', 'ringtone', 'audio'],
  },
  {
    id: 'audio-metadata',
    name: 'Audio Metadata',
    shortName: 'Metadata',
    category: 'audio',
    route: '/audio/metadata',
    description: 'Read sample rate, bitrate, duration, and ID3v2 tags.',
    formats: ['MP3', 'WAV', 'OGG', 'M4A', 'FLAC'],
    flowLabel: 'Audio → Specs & tags',
    local: true,
    badge: 'Local',
    popular: false,
    icon: 'info',
    keywords: ['metadata', 'id3', 'info', 'sample rate', 'bitrate', 'audio', 'tags'],
  },

  // IMAGES
  {
    id: 'image-converter',
    name: 'Image Converter',
    shortName: 'Convert',
    category: 'images',
    route: '/images/converter',
    description: 'Convert images between PNG, JPG, WebP, and AVIF.',
    formats: ['PNG', 'JPG', 'WebP', 'AVIF'],
    flowLabel: 'PNG / JPG → WebP / AVIF',
    local: true,
    badge: 'Local',
    popular: true,
    icon: 'image',
    keywords: ['image', 'convert', 'png', 'jpg', 'jpeg', 'webp', 'avif', 'photo'],
  },
  {
    id: 'image-compressor',
    name: 'Image Compressor',
    shortName: 'Compress',
    category: 'images',
    route: '/images/compressor',
    description: 'Reduce image file size with side-by-side quality preview.',
    formats: ['JPG', 'WebP', 'AVIF', 'PNG'],
    flowLabel: 'Image → Smaller file',
    local: true,
    badge: 'Local',
    popular: true,
    icon: 'minimize',
    keywords: ['compress', 'optimize', 'image', 'photo', 'reduce', 'size', 'quality'],
  },
  {
    id: 'image-resizer',
    name: 'Image Resizer',
    shortName: 'Resize',
    category: 'images',
    route: '/images/resizer',
    description: 'Scale images to exact pixels, percentages, or presets.',
    formats: ['PNG', 'JPG', 'WebP'],
    flowLabel: 'Image → Custom size',
    local: true,
    badge: 'Local',
    popular: false,
    icon: 'maximize',
    keywords: ['resize', 'dimensions', 'scale', 'width', 'height', 'image', 'preset'],
  },
  {
    id: 'image-cropper',
    name: 'Image Cropper',
    shortName: 'Crop',
    category: 'images',
    route: '/images/cropper',
    description: 'Crop with aspect presets, rotate 90°, and flip images.',
    formats: ['PNG', 'JPG', 'WebP'],
    flowLabel: 'Image → Cropped file',
    local: true,
    badge: 'Local',
    popular: false,
    icon: 'crop',
    keywords: ['crop', 'rotate', 'flip', 'aspect ratio', 'square', 'image'],
  },
  {
    id: 'thumbnail-extractor',
    name: 'Thumbnail Extractor',
    shortName: 'Thumbnails',
    category: 'images',
    route: '/images/thumbnail-extractor',
    description: 'Capture full-resolution still frames from a local video.',
    formats: ['PNG', 'JPG', 'WebP'],
    flowLabel: 'Video → Still frames',
    local: true,
    badge: 'Local',
    popular: false,
    icon: 'frame',
    keywords: ['thumbnail', 'frame', 'screenshot', 'poster', 'cover', 'video', 'image'],
  },
  {
    id: 'image-downloader',
    name: 'Image Downloader',
    shortName: 'Download',
    category: 'images',
    route: '/images/downloader',
    description: 'Fetch a permitted direct image URL with dimension preview.',
    formats: ['PNG', 'JPG', 'WebP'],
    flowLabel: 'Direct URL → Image',
    local: false,
    badge: 'Direct URL',
    popular: false,
    icon: 'download',
    keywords: ['download', 'url', 'image', 'link', 'direct', 'fetch'],
  },
];

export const CATEGORY_META: Record<
  ToolCategory,
  {
    label: string;
    headline: string;
    description: string;
    route: string;
  }
> = {
  video: {
    label: 'Video',
    headline: 'Video tools',
    description: 'Convert, compress, trim, inspect, and create GIFs locally in your browser.',
    route: '/video',
  },
  audio: {
    label: 'Audio',
    headline: 'Audio tools',
    description: 'Convert, extract, compress, trim, and inspect audio files locally.',
    route: '/audio',
  },
  images: {
    label: 'Images',
    headline: 'Image tools',
    description: 'Convert, compress, resize, crop, and extract video frames locally.',
    route: '/images',
  },
};
