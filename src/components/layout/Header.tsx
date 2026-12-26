import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Menu, Search, X } from 'lucide-react';
import { VoidLogo } from '@/components/brand/VoidLogo';
import { SearchModal } from './SearchModal';

const NAV_ITEMS = [
  { label: 'Video', to: '/video' },
  { label: 'Audio', to: '/audio' },
  { label: 'Images', to: '/images' },
  { label: 'Social Media', to: '/social' },
];

export function Header() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const location = useLocation();

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  return (
    <>
      <header
        className={`sticky top-0 z-40 w-full transition-all duration-200 ${
          scrolled
            ? 'border-b border-[#1E242E] bg-[#08090B]/85 backdrop-blur-xl'
            : 'border-b border-transparent bg-[#08090B]/60 backdrop-blur-md'
        }`}
      >
        <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between px-4 sm:px-6 lg:px-8">
          {/* Left: Custom VOID Logo */}
          <Link
            to="/"
            className="rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF]/60"
            aria-label="VOID Media Tools home"
          >
            <VoidLogo size={28} />
          </Link>

          {/* Center: Navigation */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1 rounded-full border border-[#1E242E] bg-[#101216]/80 p-1">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={({ isActive }) =>
                  `relative rounded-full px-4 py-1.5 text-[13px] font-medium transition-all duration-150 ${
                    isActive
                      ? 'bg-[#1A202A] text-[#F4F6F8] shadow-[0_1px_0_rgba(255,255,255,0.06)_inset]'
                      : 'text-[#969DA8] hover:text-[#F4F6F8]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Right: Search + Free tools badge + Mobile toggle */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-9 items-center gap-2 rounded-xl border border-[#252B34] bg-[#101216] px-3 text-xs text-[#969DA8] transition-all duration-150 hover:border-[#343D4B] hover:text-[#F4F6F8] cursor-pointer"
              aria-label="Search tools"
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">Search tools</span>
              <kbd className="hidden lg:inline rounded border border-[#252B34] bg-[#151920] px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] text-[#626B78]">
                ⌘K
              </kbd>
            </button>

            <span className="hidden sm:inline-flex items-center gap-1.5 rounded-full border border-[#1F2A3A] bg-[#0F151F] px-3 py-1 text-[11px] font-medium text-[#C8D0DB]">
              <span className="h-1.5 w-1.5 rounded-full bg-[#4C8DFF]" />
              Free tools
            </span>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-[#252B34] bg-[#101216] text-[#C8D0DB] md:hidden hover:border-[#343D4B] cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile menu */}
        {mobileOpen && (
          <div className="border-t border-[#1E242E] bg-[#0B0D10] md:hidden animate-void-fade-up">
            <nav aria-label="Mobile navigation" className="mx-auto max-w-[1440px] px-4 py-4 space-y-1">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-[#151920] text-[#F4F6F8]' : 'text-[#969DA8] hover:bg-[#101216] hover:text-[#F4F6F8]'
                  }`
                }
              >
                Home
              </NavLink>
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `block rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                      isActive ? 'bg-[#151920] text-[#F4F6F8]' : 'text-[#969DA8] hover:bg-[#101216] hover:text-[#F4F6F8]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <NavLink
                to="/about"
                className={({ isActive }) =>
                  `block rounded-xl px-4 py-2.5 text-sm font-medium transition-colors ${
                    isActive ? 'bg-[#151920] text-[#F4F6F8]' : 'text-[#969DA8] hover:bg-[#101216] hover:text-[#F4F6F8]'
                  }`
                }
              >
                About
              </NavLink>
            </nav>
          </div>
        )}
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
