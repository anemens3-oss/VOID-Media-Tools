import { useSeo } from '@/lib/seo';

export function PrivacyPage() {
  useSeo({
    title: 'Privacy Policy',
    description: 'Privacy-first principles behind VOID Media Tools: local file processing, no accounts, and no hidden uploads.',
    canonicalPath: '/privacy',
  });

  return (
    <article className="mx-auto max-w-[780px] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8 text-sm leading-relaxed text-[#C8D0DB]">
      <header className="border-b border-[#1E242E] pb-8">
        <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
          Legal
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-xs text-[#626B78]">Last updated: December 2026</p>
      </header>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          1. Local file processing
        </h2>
        <p>
          VOID Media Tools is designed to process user-supplied image, audio, and video files directly inside your web browser using standard Web APIs (Canvas API, Web Audio API) and client-side WebAssembly modules (FFmpeg.wasm). Your private files are not uploaded to VOID servers.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          2. No accounts or credentials
        </h2>
        <p>
          We do not require user accounts, email addresses, passwords, or social media session cookies to use any tool on this website.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          3. Direct URL downloads
        </h2>
        <p>
          When you use the Image Downloader or Video Downloader tools with a permitted direct URL, your browser fetches that resource directly from the host server. The target host may receive standard HTTP request information (such as your IP address and browser user agent) directly from your browser.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          4. External WebAssembly assets
        </h2>
        <p>
          On first use of FFmpeg-powered video tools, your browser downloads the open-source FFmpeg.wasm core binary from the public jsDelivr CDN to run video transcoding locally on your machine.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          5. Temporary browser memory
        </h2>
        <p>
          Object URLs and buffers created during processing exist only inside your current browser tab and are automatically released when you reset a tool or close the page.
        </p>
      </section>
    </article>
  );
}
