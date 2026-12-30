import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { HomePage } from '@/pages/HomePage';
import { ConsentProvider } from '@/components/ads/ConsentContext';
import { ConsentBanner } from '@/components/ads/ConsentBanner';
import { PostDownloadAdOverlay } from '@/components/ads/PostDownloadAdOverlay';
import { YandexAutoPlacement } from '@/components/ads/YandexAutoPlacement';
import { SEO_LANDING_PAGES } from '@/data/seoPages';

// Lazy-loaded secondary routes so heavy tools (FFmpeg, lamejs, gifenc, JSZip)
// do not bloat the initial homepage bundle.
const CategoryPage = lazy(() => import('@/pages/CategoryPage').then((m) => ({ default: m.CategoryPage })));
const AboutPage = lazy(() => import('@/pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const PrivacyPage = lazy(() => import('@/pages/PrivacyPage').then((m) => ({ default: m.PrivacyPage })));
const CookiesPage = lazy(() => import('@/pages/CookiesPage').then((m) => ({ default: m.CookiesPage })));
const TermsPage = lazy(() => import('@/pages/TermsPage').then((m) => ({ default: m.TermsPage })));
const ContactPage = lazy(() => import('@/pages/ContactPage').then((m) => ({ default: m.ContactPage })));
const NotFoundPage = lazy(() => import('@/pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage })));
const GuidesPage = lazy(() => import('@/pages/GuidesPage').then((m) => ({ default: m.GuidesPage })));
const SeoLandingPage = lazy(() =>
  import('@/components/seo/SeoLandingPage').then((m) => ({ default: m.SeoLandingPage })),
);

// Image Tools
const ImageConverterPage = lazy(() =>
  import('@/pages/tools/ImageConverterPage').then((m) => ({ default: m.ImageConverterPage })),
);
const ImageCompressorPage = lazy(() =>
  import('@/pages/tools/ImageCompressorPage').then((m) => ({ default: m.ImageCompressorPage })),
);
const ImageResizerPage = lazy(() =>
  import('@/pages/tools/ImageResizerPage').then((m) => ({ default: m.ImageResizerPage })),
);
const ImageCropperPage = lazy(() =>
  import('@/pages/tools/ImageCropperPage').then((m) => ({ default: m.ImageCropperPage })),
);
const ThumbnailExtractorPage = lazy(() =>
  import('@/pages/tools/ThumbnailExtractorPage').then((m) => ({ default: m.ThumbnailExtractorPage })),
);
const BatchImagePage = lazy(() =>
  import('@/pages/tools/BatchImagePage').then((m) => ({ default: m.BatchImagePage })),
);
const ImageMetadataPage = lazy(() =>
  import('@/pages/tools/ImageMetadataPage').then((m) => ({ default: m.ImageMetadataPage })),
);

// Audio Tools
const AudioConverterPage = lazy(() =>
  import('@/pages/tools/AudioConverterPage').then((m) => ({ default: m.AudioConverterPage })),
);
const AudioExtractorPage = lazy(() =>
  import('@/pages/tools/AudioExtractorPage').then((m) => ({ default: m.AudioExtractorPage })),
);
const AudioCompressorPage = lazy(() =>
  import('@/pages/tools/AudioCompressorPage').then((m) => ({ default: m.AudioCompressorPage })),
);
const AudioTrimmerPage = lazy(() =>
  import('@/pages/tools/AudioTrimmerPage').then((m) => ({ default: m.AudioTrimmerPage })),
);
const AudioMetadataPage = lazy(() =>
  import('@/pages/tools/AudioMetadataPage').then((m) => ({ default: m.AudioMetadataPage })),
);

// Video Tools
const VideoConverterPage = lazy(() =>
  import('@/pages/tools/VideoConverterPage').then((m) => ({ default: m.VideoConverterPage })),
);
const VideoCompressorPage = lazy(() =>
  import('@/pages/tools/VideoCompressorPage').then((m) => ({ default: m.VideoCompressorPage })),
);
const VideoToGifPage = lazy(() =>
  import('@/pages/tools/VideoToGifPage').then((m) => ({ default: m.VideoToGifPage })),
);
const VideoTrimmerPage = lazy(() =>
  import('@/pages/tools/VideoTrimmerPage').then((m) => ({ default: m.VideoTrimmerPage })),
);
const VideoMetadataPage = lazy(() =>
  import('@/pages/tools/VideoMetadataPage').then((m) => ({ default: m.VideoMetadataPage })),
);

function RouteFallback() {
  return (
    <div
      role="status"
      aria-label="Загрузка страницы"
      className="mx-auto flex min-h-[45vh] max-w-[1120px] items-center justify-center px-4"
    >
      <div className="h-5 w-5 animate-spin rounded-full border-2 border-[#252B34] border-t-[#4C8DFF]" />
    </div>
  );
}

export function App() {
  return (
    <ConsentProvider>
      <BrowserRouter>
        <Layout>
          <Suspense fallback={<RouteFallback />}>
            <Routes>
              <Route path="/" element={<HomePage />} />

              {/* Category hubs */}
              <Route path="/video" element={<CategoryPage category="video" />} />
              <Route path="/audio" element={<CategoryPage category="audio" />} />
              <Route path="/images" element={<CategoryPage category="images" />} />

              {/* Video tools */}
              <Route path="/video/converter" element={<VideoConverterPage />} />
              <Route path="/video/compressor" element={<VideoCompressorPage />} />
              <Route path="/video/to-gif" element={<VideoToGifPage />} />
              <Route path="/video/trimmer" element={<VideoTrimmerPage />} />
              <Route path="/video/metadata" element={<VideoMetadataPage />} />
              <Route path="/video/downloader" element={<Navigate to="/" replace />} />
              <Route path="/import" element={<Navigate to="/" replace />} />

              {/* Audio tools */}
              <Route path="/audio/converter" element={<AudioConverterPage />} />
              <Route path="/audio/extractor" element={<AudioExtractorPage />} />
              <Route path="/audio/compressor" element={<AudioCompressorPage />} />
              <Route path="/audio/trimmer" element={<AudioTrimmerPage />} />
              <Route path="/audio/metadata" element={<AudioMetadataPage />} />

              {/* Image tools */}
              <Route path="/images/converter" element={<ImageConverterPage />} />
              <Route path="/images/compressor" element={<ImageCompressorPage />} />
              <Route path="/images/resizer" element={<ImageResizerPage />} />
              <Route path="/images/cropper" element={<ImageCropperPage />} />
              <Route path="/images/thumbnail-extractor" element={<ThumbnailExtractorPage />} />
              <Route path="/images/downloader" element={<Navigate to="/" replace />} />
              <Route path="/images/batch" element={<BatchImagePage />} />
              <Route path="/images/metadata" element={<ImageMetadataPage />} />

              {/* Priority direct SEO tool routes (land straight in the working tool) */}
              <Route path="/compress-image" element={<ImageCompressorPage />} />
              <Route
                path="/png-to-jpg"
                element={
                  <ImageConverterPage
                    defaultFormat="jpeg"
                    excludeFormat="png"
                    canonicalPath="/png-to-jpg"
                    seoTitle="PNG в JPG онлайн — конвертер изображений бесплатно | VOID Media Tools"
                    seoDescription="Бесплатно конвертируйте PNG в JPG (JPEG) онлайн прямо в браузере. Настройте качество, цвет фона для прозрачности и скачайте готовый файл."
                  />
                }
              />
              <Route
                path="/jpg-to-png"
                element={
                  <ImageConverterPage
                    defaultFormat="png"
                    excludeFormat="jpeg"
                    canonicalPath="/jpg-to-png"
                    seoTitle="JPG в PNG онлайн — конвертер изображений | VOID Media Tools"
                    seoDescription="Конвертируйте JPG в PNG онлайн без потери качества прямо в браузере. Быстро, бесплатно и без отправки файлов на сервер."
                  />
                }
              />
              <Route
                path="/webp-to-png"
                element={
                  <ImageConverterPage
                    defaultFormat="png"
                    excludeFormat="webp"
                    canonicalPath="/webp-to-png"
                    seoTitle="WEBP в PNG онлайн — конвертер изображений | VOID Media Tools"
                    seoDescription="Переведите WEBP в привычный PNG онлайн прямо в браузере. Сохранение чёткости, без регистрации и без загрузки на сервер."
                  />
                }
              />
              <Route
                path="/png-to-webp"
                element={
                  <ImageConverterPage
                    defaultFormat="webp"
                    excludeFormat="png"
                    canonicalPath="/png-to-webp"
                    seoTitle="PNG в WEBP онлайн — оптимизация для сайтов | VOID Media Tools"
                    seoDescription="Конвертируйте PNG в лёгкий формат WEBP онлайн с настройкой качества прямо в браузере."
                  />
                }
              />
              <Route path="/resize-image" element={<ImageResizerPage />} />
              <Route path="/crop-image" element={<ImageCropperPage />} />
              <Route path="/compress-video" element={<VideoCompressorPage />} />
              <Route path="/mov-to-mp4" element={<VideoConverterPage />} />
              <Route path="/mp4-to-webm" element={<VideoConverterPage />} />

              {/* Legacy downloader/social routes redirect cleanly to the new home catalog */}
              <Route path="/social" element={<Navigate to="/" replace />} />
              <Route path="/social/*" element={<Navigate to="/" replace />} />

              {/* Dedicated SEO landing pages with real working tools */}
              {SEO_LANDING_PAGES.map((cfg) => (
                <Route
                  key={cfg.path}
                  path={cfg.path}
                  element={<SeoLandingPage config={cfg} />}
                />
              ))}
              <Route path="/guides" element={<GuidesPage />} />

              {/* Info & legal */}
              <Route path="/about" element={<AboutPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/cookies" element={<CookiesPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/contact" element={<ContactPage />} />

              <Route path="*" element={<NotFoundPage />} />
            </Routes>
          </Suspense>
        </Layout>
        <ConsentBanner />
        <YandexAutoPlacement />
        <PostDownloadAdOverlay />
      </BrowserRouter>
    </ConsentProvider>
  );
}

export default App;
