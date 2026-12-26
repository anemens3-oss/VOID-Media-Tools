import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';
import type { ToolDefinition } from '@/data/tools';
import { useI18n } from '@/i18n/I18nContext';
import { TOOL_TRANSLATIONS } from '@/i18n/translations';
import { ToolIcon } from './ToolIcon';

export function ToolCard({ tool }: { tool: ToolDefinition }) {
  const { lang, t } = useI18n();
  const localized = lang === 'ru' ? TOOL_TRANSLATIONS[tool.id] : undefined;

  return (
    <Link
      to={tool.route}
      className="group flex flex-col justify-between rounded-xl border border-[#222730] bg-[#0F1115] p-4 transition-colors duration-120 hover:border-[#374050] hover:bg-[#13161C] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF]/60"
    >
      <div>
        <div className="flex items-start justify-between gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-[#252B36] bg-[#14171D] text-[#C8D0DB] group-hover:text-[#F2F4F7] group-hover:border-[#374050] transition-colors">
              <ToolIcon name={tool.icon} className="h-4 w-4" />
            </span>
            <h3 className="truncate text-[14px] font-medium tracking-[-0.01em] text-[#F2F4F7]">
              {localized?.name ?? tool.name}
            </h3>
          </div>
          <ArrowRight
            className="mt-1.5 h-3.5 w-3.5 shrink-0 text-[#5F6775] transition-all duration-150 group-hover:translate-x-0.5 group-hover:text-[#4C8DFF]"
            strokeWidth={1.75}
          />
        </div>

        <p className="mt-2.5 text-[12.5px] leading-[1.45] text-[#9098A6]">
          {localized?.description ?? tool.description}
        </p>
      </div>

      <div className="mt-4 flex items-center justify-between gap-2 border-t border-[#1A1E26] pt-2.5">
        <span className="font-[var(--font-mono)] text-[10.5px] tracking-wide text-[#C8D0DB]/85">
          {localized?.flowLabel ?? tool.flowLabel ?? tool.formats.join(' · ')}
        </span>
        <span className="text-[10.5px] text-[#5F6775] shrink-0">
          {tool.local !== false ? t.home.localBadge : t.home.directUrlBadge}
        </span>
      </div>
    </Link>
  );
}
