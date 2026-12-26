import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Download, Globe, Menu, Search, X } from 'lucide-react';
import { VoidLogo } from '@/components/brand/VoidLogo';
import { useI18n } from '@/i18n/I18nContext';
import { SearchModal } from './SearchModal';

export function Header() {
  const { lang, toggleLang, t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { label: t.nav.video, to: '/video' },
    { label: t.nav.audio, to: '/audio' },
    { label: t.nav.images, to: '/images' },
    { label: t.nav.importUrl, to: '/import' },
    { label: t.nav.platforms, to: '/social' },
  ];

  useEffect(() => {
    setMobileOpen(false);
  }, [location.pathname]);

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
      <header className="sticky top-0 z-40 w-full border-b border-[#1D2129] bg-[#090A0C]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1320px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-7">
            <Link
              to="/"
              className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#4C8DFF]/60"
              aria-label="VOID Media Tools home"
            >
              <VoidLogo size={24} />
            </Link>

            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `rounded-md px-2.5 py-1.5 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[#151920] text-[#F2F4F7]'
                        : 'text-[#9098A6] hover:text-[#F2F4F7]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            {/* Language toggle button */}
            <button
              type="button"
              onClick={toggleLang}
              title={lang === 'en' ? 'Переключить на русский' : 'Switch to English'}
              aria-label={lang === 'en' ? 'Switch language to Russian' : 'Switch language to English'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#222730] bg-[#0F1115] px-2.5 font-[var(--font-mono)] text-[11px] font-medium text-[#C8D0DB] transition-colors hover:border-[#323946] hover:text-[#F2F4F7] cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[#4C8DFF]" />
              <span>{lang === 'en' ? 'RU' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[#222730] bg-[#0F1115] px-2.5 text-xs text-[#9098A6] transition-colors hover:border-[#323946] hover:text-[#F2F4F7] cursor-pointer"
              aria-label={t.nav.search}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{t.nav.search}</span>
              <kbd className="hidden lg:inline rounded bg-[#181C24] px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] text-[#5F6775]">
                ⌘K
              </kbd>
            </button>

            <Link
              to="/import"
              className="hidden sm:inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#14171D] border border-[#262C36] px-2.5 text-xs font-medium text-[#F2F4F7] hover:border-[#3A4352] transition-colors"
            >
              <Download className="h-3.5 w-3.5 text-[#4C8DFF]" />
              <span>{t.nav.import}</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#222730] bg-[#0F1115] text-[#C8D0DB] md:hidden cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[#1D2129] bg-[#0B0D10] md:hidden">
            <nav aria-label="Mobile navigation" className="mx-auto max-w-[1320px] px-4 py-3 space-y-0.5">
              <NavLink
                to="/"
                end
                className={({ isActive }) =>
                  `block rounded-md px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-[#151920] text-[#F2F4F7]' : 'text-[#9098A6] hover:text-[#F2F4F7]'
                  }`
                }
              >
                {t.nav.allTools}
              </NavLink>
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `block rounded-md px-3 py-2 text-sm font-medium ${
                      isActive ? 'bg-[#151920] text-[#F2F4F7]' : 'text-[#9098A6] hover:text-[#F2F4F7]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
              <NavLink
                to="/about"
                className={({ isActive }) =>
                  `block rounded-md px-3 py-2 text-sm font-medium ${
                    isActive ? 'bg-[#151920] text-[#F2F4F7]' : 'text-[#9098A6] hover:text-[#F2F4F7]'
                  }`
                }
              >
                {t.nav.about}
              </NavLink>
            </nav>
          </div>
        )}
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
