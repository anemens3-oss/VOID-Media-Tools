import { Link } from 'react-router-dom';
import { CheckCircle2, ChevronRight, XCircle } from 'lucide-react';
import { PLATFORMS, type PlatformInfo } from '@/data/platforms';
import { TOOLS } from '@/data/tools';
import { ToolCard } from '@/components/ui/ToolCard';
import { PlatformIcon } from '@/components/ui/PlatformIcon';
import { useSeo } from '@/lib/seo';

export function PlatformPage({ platformId }: { platformId: PlatformInfo['id'] }) {
  const platform = PLATFORMS.find((p) => p.id === platformId) ?? PLATFORMS[0];
  const recommended = TOOLS.filter((t) => platform.recommendedTools.includes(t.id));

  useSeo({
    title: `${platform.name} Media Workflows`,
    description: platform.overview,
    canonicalPath: platform.route,
  });

  return (
    <div className="mx-auto max-w-[1200px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#626B78]">
        <Link to="/" className="hover:text-[#C8D0DB] transition-colors">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <Link to="/social" className="hover:text-[#C8D0DB] transition-colors">
          Social Media
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#C8D0DB]">{platform.name}</span>
      </nav>

      <header className="mt-8 flex flex-col gap-5 border-b border-[#1E242E] pb-10">
        <div className="flex items-center gap-4">
          <div className="flex h-12 w-12 items-center justify-center rounded-2xl border border-[#252B34] bg-[#101216] text-[#F4F6F8]">
            <PlatformIcon id={platform.id} className="h-6 w-6" />
          </div>
          <span className="rounded-full border border-[#252B34] bg-[#101216] px-3 py-1 font-[var(--font-mono)] text-[11px] text-[#969DA8]">
            {platform.statusLabel}
          </span>
        </div>

        <h1 className="font-[var(--font-display)] text-3xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          {platform.headline}
        </h1>
        <p className="max-w-3xl text-base leading-relaxed text-[#969DA8]">{platform.overview}</p>
      </header>

      <div className="mt-10 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-[#252B34] bg-[#101216] p-6">
          <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
            Supported workflows
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-[#C8D0DB]">
            {platform.supportedWorkflows.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <CheckCircle2 className="h-4 w-4 text-[#4C8DFF] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-[#252B34] bg-[#101216] p-6">
          <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
            Platform limitations
          </h2>
          <ul className="mt-4 space-y-3 text-sm text-[#C8D0DB]">
            {platform.limitations.map((item) => (
              <li key={item} className="flex items-start gap-2.5">
                <XCircle className="h-4 w-4 text-[#969DA8] shrink-0 mt-0.5" />
                <span className="leading-relaxed">{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="mt-8 rounded-2xl border border-[#252B34] bg-[#101216] p-6 sm:p-8">
        <h2 className="font-[var(--font-display)] text-xl font-medium text-[#F4F6F8]">
          {platform.officialExportTitle}
        </h2>
        <ol className="mt-5 space-y-3.5 text-sm text-[#C8D0DB]">
          {platform.officialExportSteps.map((step, idx) => (
            <li key={step} className="flex items-start gap-3.5">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full border border-[#252B34] bg-[#151920] font-[var(--font-mono)] text-xs text-[#4C8DFF]">
                {idx + 1}
              </span>
              <span className="pt-0.5 leading-relaxed">{step}</span>
            </li>
          ))}
        </ol>
      </section>

      <section className="mt-14">
        <h2 className="font-[var(--font-display)] text-2xl font-medium tracking-[-0.02em] text-[#F4F6F8]">
          Recommended local tools
        </h2>
        <p className="mt-1.5 text-sm text-[#969DA8]">
          Drop your exported or owned {platform.name} files into any tool below.
        </p>
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {recommended.map((tool) => (
            <ToolCard key={tool.id} tool={tool} />
          ))}
        </div>
      </section>
    </div>
  );
}
