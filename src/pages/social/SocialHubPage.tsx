import { Link } from 'react-router-dom';
import { ArrowUpRight, ChevronRight, ShieldAlert } from 'lucide-react';
import { PLATFORMS } from '@/data/platforms';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { useSeo } from '@/lib/seo';

export function SocialHubPage() {
  useSeo({
    title: 'Social Media Compatibility',
    description:
      'Transparent platform compatibility guides for YouTube, YouTube Music, Pinterest, Instagram, and Facebook.',
    canonicalPath: '/social',
  });

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#626B78]">
        <Link to="/" className="hover:text-[#C8D0DB] transition-colors">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#C8D0DB]">Social Media</span>
      </nav>

      <header className="mt-8 max-w-2xl">
        <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
          Platform Compatibility
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          Your media. Your control.
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#969DA8]">
          VOID respects copyright, DRM, and platform terms. Learn how to officially export your own media from each platform and process those files privately inside your browser.
        </p>
      </header>

      <div className="mt-10 rounded-2xl border border-[#252B34] bg-[#101216] p-5 flex items-start gap-3.5 max-w-3xl">
        <ShieldAlert className="h-5 w-5 text-[#4C8DFF] shrink-0 mt-0.5" />
        <p className="text-sm leading-relaxed text-[#C8D0DB]">
          We never ask for your social media passwords or session cookies, and we never bypass private-content controls or DRM restrictions.
        </p>
      </div>

      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {PLATFORMS.map((platform) => (
          <Link
            key={platform.id}
            to={platform.route}
            className="group flex flex-col justify-between rounded-2xl border border-[#252B34] bg-[#101216] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3A4556] hover:bg-[#13171D]"
          >
            <div>
              <div className="flex items-center justify-between">
                <span className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#252B34] bg-[#151920] text-[#C8D0DB] group-hover:text-[#F4F6F8]">
                  <PlatformIcon id={platform.id} className="h-5 w-5" />
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#626B78] transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F4F6F8]" />
              </div>
              <h2 className="mt-5 font-[var(--font-display)] text-xl font-medium text-[#F4F6F8]">
                {platform.name}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-[#969DA8]">
                {platform.shortSummary}
              </p>
            </div>
            <div className="mt-6 pt-4 border-t border-[#1D222A] flex items-center justify-between">
              <span className="rounded-md border border-[#252B34] bg-[#151920] px-2.5 py-0.5 font-[var(--font-mono)] text-[10px] text-[#969DA8]">
                {platform.statusLabel}
              </span>
              <span className="text-xs text-[#4C8DFF]">Read guide</span>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
