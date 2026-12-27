import { Link } from 'react-router-dom';
import { Cpu, Globe, Lock, Sparkles } from 'lucide-react';
import { useSeo } from '@/lib/seo';
import { YandexAdBlock } from '@/components/ads/YandexAdBlock';
import { YANDEX_ADS_INFO_BLOCK_ID } from '@/config/ads';

export function AboutPage() {
  useSeo({
    title: 'About',
    description: 'How VOID Media Tools processes video, audio, and image files locally with privacy and precision.',
    canonicalPath: '/about',
  });

  return (
    <div className="mx-auto max-w-[960px] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-14">
      <header>
        <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
          About VOID
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          Built like a studio instrument.
        </h1>
        <p className="mt-5 text-base sm:text-lg leading-relaxed text-[#969DA8]">
          VOID Media Tools is a free, international online media toolkit engineered around speed, restraint, and local-first privacy. No accounts, no dark patterns, and no hidden uploads.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {[
          {
            icon: Cpu,
            title: 'Local-first architecture',
            body: 'Images are processed via the Canvas API, audio via Web Audio API and LAME MP3 encoding, GIFs via gifenc, and video transcoding via single-threaded FFmpeg.wasm.',
          },
          {
            icon: Lock,
            title: 'No silent uploads',
            body: 'When you drop a local file into a VOID tool, it stays inside your browser memory and temporary object URLs are revoked automatically when finished.',
          },
          {
            icon: Globe,
            title: 'Platform transparency',
            body: 'We do not circumvent DRM, scrape private social accounts, or collect login cookies. Our platform pages document official export methods clearly.',
          },
          {
            icon: Sparkles,
            title: 'Free & focused',
            body: 'All tools are currently free to use without registration, subscriptions, or invasive pop-ups. Designed to feel calm, accurate, and dependable.',
          },
        ].map((item) => (
          <div key={item.title} className="rounded-2xl border border-[#252B34] bg-[#101216] p-6">
            <item.icon className="h-5 w-5 text-[#4C8DFF]" strokeWidth={1.65} />
            <h2 className="mt-4 font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
              {item.title}
            </h2>
            <p className="mt-2 text-sm leading-relaxed text-[#969DA8]">{item.body}</p>
          </div>
        ))}
      </div>

      <div className="border-t border-[#1E242E] pt-8 flex flex-wrap gap-4">
        <Link
          to="/"
          className="inline-flex h-11 items-center rounded-xl bg-[#F4F6F8] px-5 text-sm font-medium text-[#08090B] hover:bg-white transition-colors"
        >
          Explore all tools
        </Link>
        <Link
          to="/privacy"
          className="inline-flex h-11 items-center rounded-xl border border-[#252B34] bg-[#101216] px-5 text-sm font-medium text-[#F4F6F8] hover:border-[#343D4B] transition-colors"
        >
          Read Privacy Policy
        </Link>
      </div>

      <YandexAdBlock blockId={YANDEX_ADS_INFO_BLOCK_ID} minHeight={90} />
    </div>
  );
}
