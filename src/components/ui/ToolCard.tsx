import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { ToolDefinition } from '@/data/tools';
import { ToolIcon } from './ToolIcon';

export function ToolCard({ tool }: { tool: ToolDefinition }) {
  return (
    <Link
      to={tool.route}
      className="group relative flex flex-col justify-between rounded-2xl border border-[#252B34] bg-[#101216] p-5 transition-all duration-200 hover:-translate-y-0.5 hover:border-[#3A4556] hover:bg-[#13171D] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF]/60"
    >
      {/* Subtle top-edge internal illumination */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px rounded-t-2xl bg-gradient-to-r from-transparent via-[#4C8DFF]/0 to-transparent transition-opacity duration-300 group-hover:via-[#4C8DFF]/45"
      />

      <div>
        <div className="flex items-start justify-between gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#252B34] bg-[#151920] text-[#C8D0DB] transition-all duration-200 group-hover:border-[#4C8DFF]/40 group-hover:bg-[#182131] group-hover:text-[#4C8DFF]">
            <ToolIcon name={tool.icon} className="h-[18px] w-[18px] transition-transform duration-200 group-hover:scale-105" />
          </div>
          <ArrowUpRight
            className="h-4 w-4 text-[#626B78] transition-all duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#F4F6F8]"
            strokeWidth={1.6}
          />
        </div>

        <h3 className="mt-4 font-[var(--font-display)] text-[16px] font-medium tracking-[-0.01em] text-[#F4F6F8]">
          {tool.name}
        </h3>
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#969DA8]">
          {tool.description}
        </p>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#1D222A]">
        <div className="flex flex-wrap items-center gap-1.5">
          {tool.formats.slice(0, 4).map((fmt) => (
            <span
              key={fmt}
              className="rounded-md border border-[#252B34] bg-[#151920] px-2 py-0.5 font-[var(--font-mono)] text-[10px] font-medium uppercase tracking-wider text-[#969DA8]"
            >
              {fmt}
            </span>
          ))}
        </div>
        <span className="text-[11px] font-medium text-[#626B78]">
          {tool.badge}
        </span>
      </div>
    </Link>
  );
}
