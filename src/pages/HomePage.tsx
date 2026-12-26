import { useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  HardDrive,
  Lock,
  ShieldCheck,
  Sparkles,
  UserX,
} from 'lucide-react';
import { TOOLS, type ToolCategory } from '@/data/tools';
import { PLATFORMS } from '@/data/platforms';
import { ToolCard } from '@/components/ui/ToolCard';
import { SearchInput } from '@/components/ui/SearchInput';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { HeroVisual } from '@/components/home/HeroVisual';
import { useSeo } from '@/lib/seo';

type FilterValue = 'all' | ToolCategory;

const FILTERS: Array<{ value: FilterValue; label: string }> = [
  { value: 'all', label: 'All tools' },
  { value: 'video', label: 'Video' },
  { value: 'audio', label: 'Audio' },
  { value: 'images', label: 'Images' },
];

export function HomePage() {
  useSeo({
    title: 'VOID Media Tools — Every format. One destination.',
    description:
      'Convert, compress, trim, resize, and inspect video, audio, and image files directly in your browser. Free, fast, and privacy-first.',
    canonicalPath: '/',
  });

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<FilterValue>('all');
  const searchSectionRef = useRef<HTMLElement>(null);

  const filteredTools = useMemo(() => {
    const q = query.trim().toLowerCase();
    return TOOLS.filter((tool) => {
      const matchesCat = filter === 'all' || tool.category === filter;
      if (!matchesCat) return false;
      if (!q) return true;
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        tool.formats.some((f) => f.toLowerCase().includes(q)) ||
        tool.keywords.some((k) => k.includes(q))
      );
    });
  }, [query, filter]);

  const scrollToTools = () => {
    searchSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="relative overflow-x-clip">
      {/* HERO SECTION */}
      <section className="relative border-b border-[#181D26]">
        {/* Restrained obsidian lighting backdrop */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 void-grid-bg opacity-60 [mask-image:radial-gradient(ellipse_70%_60%_at_50%_30%,#000_25%,transparent_80%)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 void-noise opacity-50"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-1/2 top-0 h-[520px] w-[960px] -translate-x-1/2 -translate-y-1/3 rounded-full"
          style={{
            background:
              'radial-gradient(ellipse at center, rgba(76, 141, 255, 0.13) 0%, rgba(76, 141, 255, 0.03) 45%, transparent 72%)',
          }}
        />

        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-16 sm:py-22 lg:py-28">
          <div className="grid grid-cols-1 items-center gap-12 lg:grid-cols-12 lg:gap-10">
            <div className="lg:col-span-7 animate-void-fade-up">
              <div className="inline-flex items-center gap-2 rounded-full border border-[#252B34] bg-[#101216]/90 px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.16em] text-[#C8D0DB]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#4C8DFF]" />
                The VOID Media Experience
              </div>

              <h1 className="mt-7 font-[var(--font-display)] text-[44px] sm:text-[62px] lg:text-[72px] font-semibold leading-[1.03] tracking-[-0.038em] text-[#F4F6F8]">
                Every format.
                <br />
                <span className="bg-gradient-to-b from-[#F4F6F8] via-[#D8DFE8] to-[#8C95A3] bg-clip-text text-transparent">
                  One destination.
                </span>
              </h1>

              <p className="mt-6 max-w-xl text-base sm:text-lg leading-relaxed text-[#969DA8]">
                Convert, compress, and transform your media with precision. Powerful browser-based tools, simple workflows, and complete control over your files.
              </p>

              <div className="mt-9 flex flex-wrap items-center gap-3.5">
                <button
                  type="button"
                  onClick={scrollToTools}
                  className="group inline-flex h-12 items-center gap-2 rounded-xl bg-[#F4F6F8] px-6 text-sm font-medium text-[#08090B] transition-all duration-150 hover:bg-white active:scale-[0.985] shadow-[0_1px_0_rgba(255,255,255,0.4)_inset,0_10px_30px_-10px_rgba(76,141,255,0.3)] cursor-pointer"
                >
                  Explore tools
                  <ArrowRight className="h-4 w-4 transition-transform duration-150 group-hover:translate-x-0.5" />
                </button>

                <Link
                  to="/about"
                  className="inline-flex h-12 items-center gap-2 rounded-xl border border-[#252B34] bg-[#101216] px-6 text-sm font-medium text-[#F4F6F8] transition-all duration-150 hover:border-[#343D4B] hover:bg-[#151920]"
                >
                  How it works
                </Link>
              </div>

              <div className="mt-9 flex flex-wrap items-center gap-x-6 gap-y-2.5 text-xs text-[#969DA8]">
                <span className="inline-flex items-center gap-2">
                  <UserX className="h-3.5 w-3.5 text-[#4C8DFF]" strokeWidth={1.75} />
                  No account required
                </span>
                <span className="inline-flex items-center gap-2">
                  <Sparkles className="h-3.5 w-3.5 text-[#4C8DFF]" strokeWidth={1.75} />
                  Free to use
                </span>
                <span className="inline-flex items-center gap-2">
                  <ShieldCheck className="h-3.5 w-3.5 text-[#4C8DFF]" strokeWidth={1.75} />
                  Private browser-based processing
                </span>
              </div>
            </div>

            <div className="lg:col-span-5 flex justify-center lg:justify-end">
              <HeroVisual />
            </div>
          </div>
        </div>
      </section>

      {/* TOOL SEARCH & DISCOVERY */}
      <section
        ref={searchSectionRef}
        id="tools"
        className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-20 sm:py-24 scroll-mt-16"
      >
        <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
          <div>
            <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
              Toolkit
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
              Find your tool.
            </h2>
            <p className="mt-2 text-sm sm:text-base text-[#969DA8]">
              Everything you need to work with video, audio, and images.
            </p>
          </div>

          <div className="w-full lg:max-w-md">
            <SearchInput
              value={query}
              onChange={setQuery}
              placeholder="What would you like to do?"
              shortcutHint="⌘K"
            />
          </div>
        </div>

        {/* Category Filter Tabs */}
        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#1A1F28] pb-4">
          <div className="flex flex-wrap items-center gap-1.5" role="tablist" aria-label="Filter tools by category">
            {FILTERS.map((f) => {
              const active = filter === f.value;
              return (
                <button
                  key={f.value}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => setFilter(f.value)}
                  className={`rounded-full px-4 py-1.5 text-xs font-medium transition-all duration-150 cursor-pointer ${
                    active
                      ? 'bg-[#F4F6F8] text-[#08090B]'
                      : 'border border-[#252B34] bg-[#101216] text-[#969DA8] hover:border-[#343D4B] hover:text-[#F4F6F8]'
                  }`}
                >
                  {f.label}
                </button>
              );
            })}
          </div>
          <span className="font-[var(--font-mono)] text-xs text-[#626B78]">
            {filteredTools.length} {filteredTools.length === 1 ? 'tool' : 'tools'}
          </span>
        </div>

        {/* Tool Grid */}
        {filteredTools.length === 0 ? (
          <div className="mt-12 rounded-2xl border border-[#252B34] bg-[#101216] py-16 text-center px-6">
            <p className="text-base font-medium text-[#F4F6F8]">No tools matched “{query}”.</p>
            <p className="mt-2 text-sm text-[#969DA8]">
              Try searching for a format like MP4, WebM, GIF, MP3, WAV, PNG, or WebP.
            </p>
            <button
              type="button"
              onClick={() => {
                setQuery('');
                setFilter('all');
              }}
              className="mt-5 inline-flex items-center rounded-xl border border-[#252B34] bg-[#151920] px-4 py-2 text-xs font-medium text-[#F4F6F8] hover:border-[#343D4B] cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {filteredTools.map((tool) => (
              <ToolCard key={tool.id} tool={tool} />
            ))}
          </div>
        )}
      </section>

      {/* EDITORIAL CATEGORY SHOWCASES */}
      <section className="border-t border-[#181D26] bg-[#0B0D10]/70">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-20 sm:py-24 space-y-20 sm:space-y-28">
          {/* VIDEO */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
                Video
              </p>
              <h2 className="mt-3 font-[var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
                Video, perfected.
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#969DA8]">
                Transform, compress, trim, inspect, or convert clips into crisp GIFs right inside your browser with precision controls and transparent progress.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[#C8D0DB]">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#4C8DFF]" /> MP4, WebM, MOV, and MKV conversion
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#4C8DFF]" /> Instant Video-to-GIF with FPS & palette control
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#4C8DFF]" /> Exact resolution, bitrate, and metadata inspection
                </li>
              </ul>
              <Link
                to="/video"
                className="group mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#F4F6F8] hover:text-[#4C8DFF] transition-colors"
              >
                Open Video suite
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-5 sm:p-7">
                <div className="aspect-[16/9] w-full rounded-xl border border-[#1E242E] bg-[#08090B] relative overflow-hidden flex items-center justify-center">
                  <div
                    className="absolute inset-0"
                    style={{
                      background:
                        'radial-gradient(480px circle at 65% 40%, rgba(76, 141, 255, 0.14), transparent 65%)',
                    }}
                  />
                  <div className="relative flex flex-col items-center gap-3 text-center px-4">
                    <span className="rounded-full border border-[#252B34] bg-[#101216]/80 px-3 py-1 font-[var(--font-mono)] text-[11px] text-[#C8D0DB]">
                      3840 × 2160 · 60 FPS · H.264
                    </span>
                    <div className="h-px w-32 bg-gradient-to-r from-transparent via-[#4C8DFF]/60 to-transparent" />
                    <span className="font-[var(--font-mono)] text-xs text-[#626B78]">
                      Local FFmpeg + Canvas Engine
                    </span>
                  </div>
                </div>
                <div className="mt-4 space-y-2">
                  <div className="flex items-center justify-between font-[var(--font-mono)] text-[10px] text-[#626B78]">
                    <span>00:00.0</span>
                    <span className="text-[#4C8DFF]">TRIM 00:04.2 → 00:18.6</span>
                    <span>00:24.0</span>
                  </div>
                  <div className="relative h-8 rounded-lg border border-[#1E242E] bg-[#0B0D10] overflow-hidden flex items-center px-1 gap-1">
                    {Array.from({ length: 24 }).map((_, i) => {
                      const active = i >= 4 && i <= 17;
                      return (
                        <div
                          key={i}
                          className={`h-5 flex-1 rounded-[2px] ${
                            active ? 'bg-[#4C8DFF]/25 border border-[#4C8DFF]/40' : 'bg-[#161A22]'
                          }`}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* AUDIO */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-7 order-2 lg:order-1">
              <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-6 sm:p-8">
                <div className="flex items-center justify-between text-xs font-[var(--font-mono)] text-[#969DA8]">
                  <span>MASTER_TRACK.WAV</span>
                  <span className="text-[#4C8DFF]">48,000 Hz · STEREO</span>
                </div>
                <div className="mt-6 flex h-32 items-center gap-[4px] rounded-xl border border-[#1E242E] bg-[#08090B] px-5">
                  {[
                    16, 28, 42, 34, 62, 54, 80, 92, 68, 86, 56, 40, 74, 96, 82, 64, 48, 72, 88, 60,
                    44, 58, 78, 52, 38, 66, 84, 46, 30, 50, 36, 22,
                  ].map((h, i) => {
                    const selected = i >= 6 && i <= 21;
                    return (
                      <div
                        key={i}
                        className="flex-1 rounded-full transition-all"
                        style={{
                          height: `${h}%`,
                          background: selected
                            ? 'linear-gradient(180deg, #6BA2FF 0%, #4C8DFF 100%)'
                            : '#27303E',
                        }}
                      />
                    );
                  })}
                </div>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2 text-[11px] font-[var(--font-mono)] text-[#626B78]">
                  <span>MP3 · WAV · OGG · M4A</span>
                  <span>Web Audio API + LAME MP3 Encoder</span>
                </div>
              </div>
            </div>

            <div className="lg:col-span-5 order-1 lg:order-2">
              <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
                Audio
              </p>
              <h2 className="mt-3 font-[var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
                Sound, without compromise.
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#969DA8]">
                Convert formats, extract soundtracks from video, trim with visual waveforms, compress podcasts, and inspect technical audio tags locally.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[#C8D0DB]">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#4C8DFF]" /> Instant lossless WAV & MP3 encoding
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#4C8DFF]" /> Extract audio tracks directly from local videos
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#4C8DFF]" /> Fade-in, fade-out, and dynamic compression
                </li>
              </ul>
              <Link
                to="/audio"
                className="group mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#F4F6F8] hover:text-[#4C8DFF] transition-colors"
              >
                Open Audio suite
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>
          </div>

          {/* IMAGES */}
          <div className="grid grid-cols-1 items-center gap-10 lg:grid-cols-12">
            <div className="lg:col-span-5">
              <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
                Images
              </p>
              <h2 className="mt-3 font-[var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
                Every pixel matters.
              </h2>
              <p className="mt-4 text-sm sm:text-base leading-relaxed text-[#969DA8]">
                Convert between PNG, JPG, WebP, and AVIF, optimize file weight with live split comparison, resize with presets, crop with precision, and capture video thumbnails.
              </p>
              <ul className="mt-6 space-y-2.5 text-sm text-[#C8D0DB]">
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#4C8DFF]" /> Live before/after compression savings
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#4C8DFF]" /> Interactive cropper with rotate & flip
                </li>
                <li className="flex items-center gap-2.5">
                  <Check className="h-4 w-4 text-[#4C8DFF]" /> Instant local frame & thumbnail extraction
                </li>
              </ul>
              <Link
                to="/images"
                className="group mt-7 inline-flex items-center gap-2 text-sm font-medium text-[#F4F6F8] hover:text-[#4C8DFF] transition-colors"
              >
                Open Image suite
                <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
              </Link>
            </div>

            <div className="lg:col-span-7">
              <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-6 sm:p-8">
                <div className="grid grid-cols-3 gap-4">
                  {[
                    { label: 'PNG', meta: 'Lossless', size: '4.2 MB' },
                    { label: 'WebP', meta: 'Quality 84', size: '680 KB', active: true },
                    { label: 'AVIF', meta: 'Next-gen', size: '410 KB' },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className={`rounded-xl border p-4 transition-colors ${
                        item.active
                          ? 'border-[#4C8DFF]/50 bg-[#121A26]'
                          : 'border-[#1E242E] bg-[#0B0D10]'
                      }`}
                    >
                      <div className="h-20 rounded-lg border border-[#252B34] bg-gradient-to-br from-[#1B222E] via-[#0F131A] to-[#08090B] flex items-center justify-center">
                        <span className="font-[var(--font-mono)] text-xs font-medium text-[#F4F6F8]">
                          .{item.label.toLowerCase()}
                        </span>
                      </div>
                      <p className="mt-3 text-xs font-medium text-[#F4F6F8]">{item.meta}</p>
                      <p className="mt-0.5 font-[var(--font-mono)] text-[11px] text-[#626B78]">
                        {item.size}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SOCIAL MEDIA COMPATIBILITY */}
      <section className="border-t border-[#181D26]">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
          <div className="max-w-2xl">
            <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
              Platform Workflows
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
              Your media. Your control.
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[#969DA8]">
              Transparent support for major platforms. We never bypass DRM, scrape private content, or ask for your credentials — explore official export workflows and process your own media locally.
            </p>
          </div>

          <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
            {PLATFORMS.map((platform) => (
              <Link
                key={platform.id}
                to={platform.route}
                className="group flex flex-col justify-between rounded-2xl border border-[#252B34] bg-[#101216] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3A4556] hover:bg-[#13171D]"
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#252B34] bg-[#151920] text-[#C8D0DB] group-hover:text-[#F4F6F8] group-hover:border-[#343D4B] transition-colors">
                      <PlatformIcon id={platform.id} className="h-5 w-5" />
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-[#626B78] transition-all group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-[#F4F6F8]" />
                  </div>
                  <h3 className="mt-4 font-[var(--font-display)] text-[15px] font-medium text-[#F4F6F8]">
                    {platform.name}
                  </h3>
                  <p className="mt-1.5 text-xs leading-relaxed text-[#969DA8]">
                    {platform.shortSummary}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-[#1D222A]">
                  <span className="inline-flex rounded-md border border-[#252B34] bg-[#151920] px-2 py-0.5 font-[var(--font-mono)] text-[10px] text-[#969DA8]">
                    {platform.statusLabel}
                  </span>
                </div>
              </Link>
            ))}
          </div>
        </div>
      </section>

      {/* PRIVACY SECTION */}
      <section className="border-t border-[#181D26] bg-[#0B0D10]/70">
        <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-20 sm:py-24">
          <div className="max-w-2xl">
            <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
              Privacy Architecture
            </p>
            <h2 className="mt-2.5 font-[var(--font-display)] text-3xl sm:text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
              Your files stay yours.
            </h2>
            <p className="mt-3 text-sm sm:text-base text-[#969DA8]">
              Built from the ground up for local browser processing and zero unnecessary data collection.
            </p>
          </div>

          <div className="mt-12 grid grid-cols-1 gap-8 md:grid-cols-3">
            {[
              {
                icon: UserX,
                title: 'No account required',
                body: 'Open any tool and begin immediately. No sign-ups, no passwords, no social cookies, and no subscriptions.',
              },
              {
                icon: HardDrive,
                title: 'Local processing where supported',
                body: 'Image, audio, GIF, metadata, and video operations execute right inside your browser using native Web APIs and FFmpeg.wasm.',
              },
              {
                icon: Lock,
                title: 'No hidden uploads',
                body: 'We do not silently copy your private files to remote servers. Temporary object URLs are released as soon as you reset or close the tab.',
              },
            ].map((item) => (
              <div key={item.title} className="border-t border-[#252B34] pt-6">
                <item.icon className="h-5 w-5 text-[#4C8DFF]" strokeWidth={1.65} />
                <h3 className="mt-4 font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-[#969DA8]">{item.body}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
