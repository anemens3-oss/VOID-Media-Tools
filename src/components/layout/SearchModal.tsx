import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { TOOLS } from '@/data/tools';
import { useI18n } from '@/i18n/I18nContext';
import { TOOL_TRANSLATIONS } from '@/i18n/translations';
import { ToolIcon } from '@/components/ui/ToolIcon';

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { lang, t } = useI18n();
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS.slice(0, 8);
    return TOOLS.filter((tool) => {
      const ru = TOOL_TRANSLATIONS[tool.id];
      return (
        tool.name.toLowerCase().includes(q) ||
        tool.description.toLowerCase().includes(q) ||
        tool.category.toLowerCase().includes(q) ||
        (ru?.name.toLowerCase().includes(q) ?? false) ||
        (ru?.description.toLowerCase().includes(q) ?? false) ||
        tool.keywords.some((k) => k.includes(q)) ||
        tool.formats.some((f) => f.toLowerCase().includes(q))
      );
    });
  }, [query]);

  useEffect(() => {
    if (open) {
      setQuery('');
      setActiveIndex(0);
      window.setTimeout(() => inputRef.current?.focus(), 30);
    }
  }, [open]);

  useEffect(() => {
    setActiveIndex(0);
  }, [results.length]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      } else if (e.key === 'ArrowDown') {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % Math.max(1, results.length));
      } else if (e.key === 'ArrowUp') {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + Math.max(1, results.length)) % Math.max(1, results.length));
      } else if (e.key === 'Enter' && results[activeIndex]) {
        e.preventDefault();
        navigate(results[activeIndex].route);
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open, results, activeIndex, navigate, onClose]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#090A0C]/80 backdrop-blur-sm px-4 pt-20 sm:pt-28"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search VOID Media Tools"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-xl border border-[#222730] bg-[#0F1115] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)] animate-void-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#1A1E26] px-4 py-3">
          <Search className="h-4 w-4 text-[#5F6775] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchModal.placeholder}
            className="w-full bg-transparent text-sm text-[#F2F4F7] placeholder-[#5F6775] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-7 w-7 items-center justify-center rounded-md text-[#9098A6] hover:bg-[#14171D] hover:text-[#F2F4F7] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-1.5">
          {results.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-[#9098A6]">{t.searchModal.empty} “{query}”.</p>
              <p className="mt-1 text-xs text-[#5F6775]">{t.searchModal.emptyHint}</p>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {results.map((tool, index) => {
                const localized = lang === 'ru' ? TOOL_TRANSLATIONS[tool.id] : undefined;
                return (
                  <li key={tool.id}>
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(index)}
                      onClick={() => {
                        navigate(tool.route);
                        onClose();
                      }}
                      className={`flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left transition-colors cursor-pointer ${
                        index === activeIndex
                          ? 'bg-[#171B23] text-[#F2F4F7]'
                          : 'text-[#9098A6] hover:bg-[#13161D]'
                      }`}
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div
                          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                            index === activeIndex
                              ? 'border-[#4C8DFF]/50 bg-[#141F30] text-[#4C8DFF]'
                              : 'border-[#222730] bg-[#14171D] text-[#9098A6]'
                          }`}
                        >
                          <ToolIcon name={tool.icon} className="h-4 w-4" />
                        </div>
                        <div className="min-w-0">
                          <p className="text-[13px] font-medium text-[#F2F4F7] truncate">
                            {localized?.name ?? tool.name}
                          </p>
                          <p className="text-xs text-[#5F6775] truncate">
                            {localized?.description ?? tool.description}
                          </p>
                        </div>
                      </div>
                      <ArrowRight
                        className={`h-3.5 w-3.5 shrink-0 transition-opacity ${
                          index === activeIndex ? 'opacity-100 text-[#4C8DFF]' : 'opacity-0'
                        }`}
                      />
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#1A1E26] bg-[#0B0D10] px-4 py-2 text-[11px] text-[#5F6775]">
          <div className="flex items-center gap-3">
            <span>{t.searchModal.navigate}</span>
            <span>{t.searchModal.open}</span>
          </div>
          <span>{t.searchModal.close}</span>
        </div>
      </div>
    </div>
  );
}
