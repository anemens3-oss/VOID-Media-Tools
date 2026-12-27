import { useEffect, type ReactNode } from 'react';
import { useLocation } from 'react-router-dom';
import { Header } from './Header';
import { Footer } from './Footer';
import { LiveWallpaper } from './LiveWallpaper';
import { YandexAdBlock } from '@/components/ads/YandexAdBlock';
import { YANDEX_ADS_FOOTER_BLOCK_ID } from '@/config/ads';

export function Layout({ children }: { children: ReactNode }) {
  const { pathname } = useLocation();

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, [pathname]);

  return (
    <div className="relative flex min-h-screen flex-col text-[#F4F6F8]">
      <LiveWallpaper />
      <div className="relative z-10 flex min-h-screen flex-col">
        <Header />
        <main className="flex-1">{children}</main>
        <div className="mx-auto w-full max-w-[1200px] px-4 sm:px-6 pb-8">
          <YandexAdBlock blockId={YANDEX_ADS_FOOTER_BLOCK_ID} minHeight={90} mandatory />
        </div>
        <Footer />
      </div>
    </div>
  );
}
