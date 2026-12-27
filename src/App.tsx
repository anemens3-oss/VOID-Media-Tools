import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from '@/components/layout/Layout';
import { HomePage } from '@/pages/HomePage';
import { CategoryPage } from '@/pages/CategoryPage';
import { AboutPage } from '@/pages/AboutPage';
import { PrivacyPage } from '@/pages/PrivacyPage';
import { CookiesPage } from '@/pages/CookiesPage';
import { TermsPage } from '@/pages/TermsPage';
import { ContactPage } from '@/pages/ContactPage';
import { NotFoundPage } from '@/pages/NotFoundPage';
import { ConsentProvider } from '@/components/ads/ConsentContext';
import { ConsentBanner } from '@/components/ads/ConsentBanner';
import { PostDownloadAdOverlay } from '@/components/ads/PostDownloadAdOverlay';

// Image Tools
import { ImageConverterPage } from '@/pages/tools/ImageConverterPage';
import { ImageCompressorPage } from '@/pages/tools/ImageCompressorPage';
import { ImageResizerPage } from '@/pages/tools/ImageResizerPage';
import { ImageCropperPage } from '@/pages/tools/ImageCropperPage';
import { ThumbnailExtractorPage } from '@/pages/tools/ThumbnailExtractorPage';
import { ImageDownloaderPage } from '@/pages/tools/ImageDownloaderPage';
import { BatchImagePage } from '@/pages/tools/BatchImagePage';
import { ImageMetadataPage } from '@/pages/tools/ImageMetadataPage';

// Audio Tools
import { AudioConverterPage } from '@/pages/tools/AudioConverterPage';
import { AudioExtractorPage } from '@/pages/tools/AudioExtractorPage';
import { AudioCompressorPage } from '@/pages/tools/AudioCompressorPage';
import { AudioTrimmerPage } from '@/pages/tools/AudioTrimmerPage';
import { AudioMetadataPage } from '@/pages/tools/AudioMetadataPage';

// Video Tools
import { VideoConverterPage } from '@/pages/tools/VideoConverterPage';
import { VideoCompressorPage } from '@/pages/tools/VideoCompressorPage';
import { VideoToGifPage } from '@/pages/tools/VideoToGifPage';
import { VideoTrimmerPage } from '@/pages/tools/VideoTrimmerPage';
import { VideoMetadataPage } from '@/pages/tools/VideoMetadataPage';
import { VideoDownloaderPage } from '@/pages/tools/VideoDownloaderPage';

// Supported Services & Import
import { SocialHubPage } from '@/pages/social/SocialHubPage';
import { PlatformPage } from '@/pages/social/PlatformPage';
import { ImportMediaPage } from '@/pages/ImportMediaPage';
import { GuidesPage } from '@/pages/GuidesPage';
import { SeoLandingPage } from '@/components/seo/SeoLandingPage';
import { SEO_LANDING_PAGES } from '@/data/seoPages';

export function App() {
  return (
    <ConsentProvider>
      <BrowserRouter>
        <Layout>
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
          <Route path="/video/downloader" element={<VideoDownloaderPage />} />
          <Route path="/import" element={<ImportMediaPage />} />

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
          <Route path="/images/downloader" element={<ImageDownloaderPage />} />
          <Route path="/images/batch" element={<BatchImagePage />} />
          <Route path="/images/metadata" element={<ImageMetadataPage />} />

          {/* Supported platforms: YouTube, YouTube Music, Pinterest */}
          <Route path="/social" element={<SocialHubPage />} />
          <Route path="/social/youtube" element={<PlatformPage platformId="youtube" />} />
          <Route path="/social/youtube-music" element={<PlatformPage platformId="youtube-music" />} />
          <Route path="/social/pinterest" element={<PlatformPage platformId="pinterest" />} />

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
        </Layout>
        <ConsentBanner />
        <PostDownloadAdOverlay />
      </BrowserRouter>
    </ConsentProvider>
  );
}

export default App;
