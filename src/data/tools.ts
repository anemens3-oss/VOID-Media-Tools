export type ToolCategory = 'video' | 'audio' | 'images';

export interface ToolDefinition {
  id: string;
  name: string;
  shortName: string;
  category: ToolCategory;
  route: string;
  description: string;
  formats: string[];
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
    description: 'Convert video files between MP4, WebM, MOV, and MKV locally in your browser.',
    formats: ['MP4', 'WebM', 'MOV', 'MKV'],
    badge: 'Local · FFmpeg',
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
    description: 'Reduce video file size with adjustable quality, CRF, and resolution scaling.',
    formats: ['MP4', 'WebM'],
    badge: 'Local · FFmpeg',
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
    description: 'Turn video segments into crisp animated GIFs with FPS, width, and palette control.',
    formats: ['GIF'],
    badge: 'Instant Local',
    popular: true,
    icon: 'film',
    keywords: ['gif', 'animate', 'clip', 'loop', 'video', 'meme'],
  },
  {
    id: 'video-trimmer',
    name: 'Video Trimmer',
    shortName: 'Trim',
    category: 'video',
    route: '/video/trimmer',
    description: 'Cut video clips precisely by start and end timestamps with live preview.',
    formats: ['MP4', 'WebM', 'MOV'],
    badge: 'Local · FFmpeg',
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
    description: 'Inspect resolution, duration, container, codec hints, bitrate, and aspect ratio.',
    formats: ['MP4', 'WebM', 'MOV', 'MKV'],
    badge: 'Instant Local',
    popular: false,
    icon: 'info',
    keywords: ['metadata', 'info', 'inspect', 'resolution', 'codec', 'bitrate', 'duration', 'video'],
  },
  {
    id: 'video-downloader',
    name: 'Video Downloader',
    shortName: 'Download',
    category: 'video',
    route: '/video/downloader',
    description: 'Fetch permitted direct video URLs and authorized media files with transparent status.',
    formats: ['Direct URL'],
    badge: 'Authorized Only',
    popular: false,
    icon: 'download',
    keywords: ['download', 'url', 'link', 'fetch', 'direct', 'video'],
  },

  // AUDIO
  {
    id: 'audio-converter',
    name: 'Audio Converter',
    shortName: 'Convert',
    category: 'audio',
    route: '/audio/converter',
    description: 'Convert audio files to MP3, WAV, OGG, or M4A with sample rate and channel controls.',
    formats: ['MP3', 'WAV', 'OGG', 'M4A'],
    badge: 'Instant Local',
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
    description: 'Separate the audio track from your video files and export as MP3, WAV, or WebM.',
    formats: ['MP3', 'WAV', 'OGG'],
    badge: 'Instant Local',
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
    description: 'Shrink audio size with bitrate, sample rate, mono downmix, and optional normalization.',
    formats: ['MP3', 'OGG'],
    badge: 'Instant Local',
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
    description: 'Visual waveform trimming with fade-in, fade-out, and instant lossless WAV or MP3 export.',
    formats: ['MP3', 'WAV'],
    badge: 'Instant Local',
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
    description: 'Inspect sample rate, channels, duration, bitrate, ID3 tags, and waveform peak profile.',
    formats: ['MP3', 'WAV', 'OGG', 'M4A', 'FLAC'],
    badge: 'Instant Local',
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
    description: 'Convert images between PNG, JPG, WebP, and AVIF with browser-native encoding.',
    formats: ['PNG', 'JPG', 'WebP', 'AVIF'],
    badge: 'Instant Local',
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
    description: 'Optimize image size with live before/after comparison and exact byte savings.',
    formats: ['JPG', 'WebP', 'AVIF', 'PNG'],
    badge: 'Instant Local',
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
    description: 'Resize images to exact pixels, percentages, or social media presets with aspect lock.',
    formats: ['PNG', 'JPG', 'WebP'],
    badge: 'Instant Local',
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
    description: 'Interactive crop frame with aspect ratios, rotate 90°, flip controls, and crisp export.',
    formats: ['PNG', 'JPG', 'WebP'],
    badge: 'Instant Local',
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
    description: 'Capture high-resolution video frames or generate a contact sheet from local videos.',
    formats: ['PNG', 'JPG', 'WebP'],
    badge: 'Instant Local',
    popular: true,
    icon: 'frame',
    keywords: ['thumbnail', 'frame', 'screenshot', 'poster', 'cover', 'video', 'image'],
  },
  {
    id: 'image-downloader',
    name: 'Image Downloader',
    shortName: 'Download',
    category: 'images',
    route: '/images/downloader',
    description: 'Download permitted direct image URLs with dimension preview and optional conversion.',
    formats: ['Direct URL'],
    badge: 'Permitted URLs',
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
    headline: 'Video, perfected.',
    description: 'Transform video files with precision, transparency, and local control.',
    route: '/video',
  },
  audio: {
    label: 'Audio',
    headline: 'Sound, without compromise.',
    description: 'Convert, extract, trim, and inspect audio locally in seconds.',
    route: '/audio',
  },
  images: {
    label: 'Images',
    headline: 'Every pixel matters.',
    description: 'Resize, compress, crop, and convert images with instant native speed.',
    route: '/images',
  },
};
