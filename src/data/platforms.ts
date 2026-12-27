export interface PlatformInfo {
  id: 'youtube' | 'youtube-music' | 'pinterest';
  name: string;
  route: string;
  statusLabel: string;
  shortSummary: string;
  recommendedTools: string[];
}

export const PLATFORMS: PlatformInfo[] = [
  {
    id: 'youtube',
    name: 'YouTube',
    route: '/social/youtube',
    statusLabel: 'yt-dlp · До 1080p/4K',
    shortSummary: 'Анализ реальных форматов и скачивание видео с объединением аудио через FFmpeg.',
    recommendedTools: ['video-compressor', 'audio-extractor', 'thumbnail-extractor', 'video-to-gif'],
  },
  {
    id: 'youtube-music',
    name: 'YouTube Music',
    route: '/social/youtube-music',
    statusLabel: 'yt-dlp · Аудио',
    shortSummary: 'Получение метаданных трека и скачивание реально доступных аудиоформатов.',
    recommendedTools: ['audio-converter', 'audio-trimmer', 'audio-compressor', 'audio-metadata'],
  },
  {
    id: 'pinterest',
    name: 'Pinterest',
    route: '/social/pinterest',
    statusLabel: 'yt-dlp · Прямой CDN',
    shortSummary: 'Скачивание изображений и видео в оригинальном разрешении без потери качества.',
    recommendedTools: ['image-cropper', 'image-resizer', 'image-compressor', 'image-converter'],
  },
];
