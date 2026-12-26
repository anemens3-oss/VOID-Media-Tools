import { Mail, MessageSquare } from 'lucide-react';
import { useSeo } from '@/lib/seo';

export function ContactPage() {
  useSeo({
    title: 'Contact',
    description: 'Contact information and support guidance for VOID Media Tools.',
    canonicalPath: '/contact',
  });

  return (
    <div className="mx-auto max-w-[780px] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-10">
      <header className="border-b border-[#1E242E] pb-8">
        <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
          Contact
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          Get in touch.
        </h1>
        <p className="mt-3 text-base text-[#969DA8]">
          Questions, bug reports, format requests, or copyright inquiries.
        </p>
      </header>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-6">
          <Mail className="h-5 w-5 text-[#4C8DFF]" strokeWidth={1.65} />
          <h2 className="mt-4 font-[var(--font-display)] text-base font-medium text-[#F4F6F8]">
            General & Support
          </h2>
          <p className="mt-1.5 font-[var(--font-mono)] text-xs text-[#969DA8]">
            support@voidmediatools.com
          </p>
        </div>
        <div className="rounded-2xl border border-[#252B34] bg-[#101216] p-6">
          <MessageSquare className="h-5 w-5 text-[#4C8DFF]" strokeWidth={1.65} />
          <h2 className="mt-4 font-[var(--font-display)] text-base font-medium text-[#F4F6F8]">
            Copyright & Compliance
          </h2>
          <p className="mt-1.5 font-[var(--font-mono)] text-xs text-[#969DA8]">
            legal@voidmediatools.com
          </p>
        </div>
      </div>
    </div>
  );
}
