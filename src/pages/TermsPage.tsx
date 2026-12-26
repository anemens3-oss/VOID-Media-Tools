import { useSeo } from '@/lib/seo';

export function TermsPage() {
  useSeo({
    title: 'Terms of Service',
    description: 'Terms of use for VOID Media Tools, including acceptable use and copyright responsibilities.',
    canonicalPath: '/terms',
  });

  return (
    <article className="mx-auto max-w-[780px] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8 text-sm leading-relaxed text-[#C8D0DB]">
      <header className="border-b border-[#1E242E] pb-8">
        <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
          Legal
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          Terms of Service
        </h1>
        <p className="mt-2 text-xs text-[#626B78]">Last updated: December 2026</p>
      </header>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          1. Authorized use only
        </h2>
        <p>
          You agree to use VOID Media Tools only with media files or direct URLs that you own, created, or have explicit legal permission to process and download.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          2. Respect for platform protections
        </h2>
        <p>
          VOID Media Tools does not bypass DRM, paywalls, authentication checks, or third-party platform download restrictions. Users remain solely responsible for complying with the terms of service of any external website they access.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          3. As-is availability
        </h2>
        <p>
          These browser-based tools are provided free of charge on an “as is” basis without warranties of uninterrupted availability. Always keep backup copies of important original files before editing or converting.
        </p>
      </section>
    </article>
  );
}
