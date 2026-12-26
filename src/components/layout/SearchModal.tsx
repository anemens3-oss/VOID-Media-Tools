import { useState, useEffect, useRef, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Search, X } from 'lucide-react';
import { TOOLS } from '@/data/tools';
import { ToolIcon } from '@/components/ui/ToolIcon';

export function SearchModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [query, setQuery] = useState('');
  const [activeIndex, setActiveIndex] = useState(0);
  const inputRef = useRef<HTMLInputElement>(null);
  const navigate = useNavigate();

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return TOOLS.slice(0, 8);
    return TOOLS.filter(
      (t) =>
        t.name.toLowerCase().includes(q) ||
        t.description.toLowerCase().includes(q) ||
        t.category.toLowerCase().includes(q) ||
        t.keywords.some((k) => k.includes(q)) ||
        t.formats.some((f) => f.toLowerCase().includes(q)),
    );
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
      className="fixed inset-0 z-50 flex items-start justify-center bg-[#08090B]/80 backdrop-blur-sm px-4 pt-20 sm:pt-28"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Search VOID Media Tools"
    >
      <div
        className="w-full max-w-xl overflow-hidden rounded-2xl border border-[#252B34] bg-[#101216] shadow-[0_32px_80px_-20px_rgba(0,0,0,0.85)] animate-void-fade-up"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-3 border-b border-[#1E242E] px-4 py-3.5">
          <Search className="h-4 w-4 text-[#626B78] shrink-0" />
          <input
            ref={inputRef}
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="What would you like to do?"
            className="w-full bg-transparent text-sm text-[#F4F6F8] placeholder-[#626B78] focus:outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="flex h-7 w-7 items-center justify-center rounded-lg text-[#969DA8] hover:bg-[#151920] hover:text-[#F4F6F8] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="max-h-[380px] overflow-y-auto p-2">
          {results.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-sm text-[#969DA8]">No tools matched “{query}”.</p>
              <p className="mt-1 text-xs text-[#626B78]">
                Try searching for MP4, GIF, MP3, WebP, crop, trim, or metadata.
              </p>
            </div>
          ) : (
            <ul className="space-y-0.5">
              {results.map((tool, index) => (
                <li key={tool.id}>
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(index)}
                    onClick={() => {
                      navigate(tool.route);
                      onClose();
                    }}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left transition-colors cursor-pointer ${
                      index === activeIndex
                        ? 'bg-[#171C25] text-[#F4F6F8]'
                        : 'text-[#969DA8] hover:bg-[#141820]'
                    }`}
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border ${
                          index === activeIndex
                            ? 'border-[#4C8DFF]/40 bg-[#182334] text-[#4C8DFF]'
                            : 'border-[#252B34] bg-[#151920] text-[#969DA8]'
                        }`}
                      >
                        <ToolIcon name={tool.icon} className="h-4 w-4" />
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[#F4F6F8] truncate">{tool.name}</p>
                        <p className="text-xs text-[#626B78] truncate">{tool.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="hidden sm:inline rounded-md border border-[#252B34] bg-[#151920] px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] uppercase text-[#626B78]">
                        {tool.category}
                      </span>
                      <ArrowRight
                        className={`h-3.5 w-3.5 transition-opacity ${
                          index === activeIndex ? 'opacity-100 text-[#4C8DFF]' : 'opacity-0'
                        }`}
                      />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="flex items-center justify-between border-t border-[#1E242E] bg-[#0B0D10] px-4 py-2.5 text-[11px] text-[#626B78]">
          <div className="flex items-center gap-3">
            <span>↑↓ Navigate</span>
            <span>↵ Open tool</span>
          </div>
          <span>Esc to close</span>
        </div>
      </div>
    </div>
  );
}
