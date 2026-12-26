import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { useSeo } from '@/lib/seo';

export function NotFoundPage() {
  useSeo({
    title: 'Page Not Found',
    description: 'The requested page could not be found on VOID Media Tools.',
  });

  return (
    <div className="mx-auto flex max-w-xl flex-col items-center justify-center px-4 py-28 text-center">
      <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.2em] text-[#4C8DFF]">
        404
      </p>
      <h1 className="mt-3 font-[var(--font-display)] text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
        Page not found.
      </h1>
      <p className="mt-3 text-sm text-[#969DA8]">
        The route you requested does not exist or may have moved.
      </p>
      <Link
        to="/"
        className="mt-8 inline-flex h-11 items-center gap-2 rounded-xl bg-[#F4F6F8] px-5 text-sm font-medium text-[#08090B] hover:bg-white transition-colors"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to VOID
      </Link>
    </div>
  );
}
