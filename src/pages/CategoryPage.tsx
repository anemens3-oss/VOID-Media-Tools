import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';
import { CATEGORY_META, TOOLS, type ToolCategory } from '@/data/tools';
import { ToolCard } from '@/components/ui/ToolCard';
import { useSeo } from '@/lib/seo';

export function CategoryPage({ category }: { category: ToolCategory }) {
  const meta = CATEGORY_META[category];
  const tools = TOOLS.filter((t) => t.category === category);

  useSeo({
    title: `${meta.label} Tools`,
    description: meta.description,
    canonicalPath: meta.route,
  });

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-8 py-12 sm:py-16">
      <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-[#626B78]">
        <Link to="/" className="hover:text-[#C8D0DB] transition-colors">
          Home
        </Link>
        <ChevronRight className="h-3.5 w-3.5" />
        <span className="text-[#C8D0DB]">{meta.label}</span>
      </nav>

      <header className="mt-8 max-w-2xl">
        <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
          {meta.label} Suite
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-4xl sm:text-5xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          {meta.headline}
        </h1>
        <p className="mt-4 text-base leading-relaxed text-[#969DA8]">{meta.description}</p>
      </header>

      <div className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {tools.map((tool) => (
          <ToolCard key={tool.id} tool={tool} />
        ))}
      </div>
    </div>
  );
}
