import { useState, useEffect } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Globe, Menu, Search, X } from 'lucide-react';
import { VoidLogo } from '@/components/brand/VoidLogo';
import { useI18n } from '@/i18n/I18nContext';
import { SearchModal } from './SearchModal';
import { ThemeToggle } from './ThemeToggle';

export function Header() {
  const { lang, toggleLang, t } = useI18n();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const location = useLocation();

  const navItems = [
    { label: lang === 'ru' ? 'Все инструменты' : 'All Tools', to: '/' },
    { label: lang === 'ru' ? 'Изображения' : 'Images', to: '/images' },
    { label: lang === 'ru' ? 'Видео' : 'Video', to: '/video' },
    { label: lang === 'ru' ? 'Аудио' : 'Audio', to: '/audio' },
    { label: lang === 'ru' ? 'О сервисе' : 'About', to: '/about' },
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
      <header className="sticky top-0 z-40 w-full border-b border-[var(--void-border)] bg-[var(--void-surface)]/92 backdrop-blur-md">
        <div className="mx-auto flex h-14 max-w-[1240px] items-center justify-between px-4 sm:px-6">
          <div className="flex items-center gap-7">
            <Link
              to="/"
              className="rounded-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--void-accent)]/50"
              aria-label="VOID Media Tools home"
            >
              <VoidLogo size={24} />
            </Link>

            <nav aria-label="Main navigation" className="hidden md:flex items-center gap-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `rounded-lg px-3 py-1.5 text-[13px] font-medium transition-colors ${
                      isActive
                        ? 'bg-[var(--void-accent-soft)] text-[var(--void-accent)]'
                        : 'text-[var(--void-fg-secondary)] hover:bg-[var(--void-surface-muted)] hover:text-[var(--void-fg)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              className="inline-flex h-8 items-center gap-2 rounded-lg border border-[var(--void-border)] bg-[var(--void-surface)] px-2.5 text-xs text-[var(--void-fg-secondary)] transition-colors hover:border-[var(--void-border-strong)] hover:text-[var(--void-fg)] cursor-pointer"
              aria-label={t.nav.search}
            >
              <Search className="h-3.5 w-3.5" />
              <span className="hidden lg:inline">{t.nav.search}</span>
              <kbd className="hidden lg:inline rounded bg-[var(--void-surface-muted)] px-1.5 py-0.5 font-[var(--font-mono)] text-[10px] text-[var(--void-fg-muted)]">
                ⌘K
              </kbd>
            </button>

            <ThemeToggle />

            <button
              type="button"
              onClick={toggleLang}
              title={lang === 'en' ? 'Переключить на русский' : 'Switch to English'}
              aria-label={lang === 'en' ? 'Switch language to Russian' : 'Switch language to English'}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[var(--void-border)] bg-[var(--void-surface)] px-2.5 font-[var(--font-mono)] text-[11px] font-medium text-[var(--void-fg-secondary)] transition-colors hover:border-[var(--void-border-strong)] hover:text-[var(--void-fg)] cursor-pointer"
            >
              <Globe className="h-3.5 w-3.5 text-[var(--void-accent)]" />
              <span>{lang === 'en' ? 'RU' : 'EN'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMobileOpen((prev) => !prev)}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[var(--void-border)] bg-[var(--void-surface)] text-[var(--void-fg-secondary)] md:hidden cursor-pointer"
              aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
              aria-expanded={mobileOpen}
            >
              {mobileOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="border-t border-[var(--void-border)] bg-[var(--void-surface)] md:hidden">
            <nav aria-label="Mobile navigation" className="mx-auto max-w-[1240px] px-4 py-3 space-y-1">
              {navItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.to === '/'}
                  className={({ isActive }) =>
                    `block rounded-lg px-3 py-2 text-sm font-medium ${
                      isActive
                        ? 'bg-[var(--void-accent-soft)] text-[var(--void-accent)]'
                        : 'text-[var(--void-fg-secondary)] hover:bg-[var(--void-surface-muted)] hover:text-[var(--void-fg)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
          </div>
        )}
      </header>

      <SearchModal open={searchOpen} onClose={() => setSearchOpen(false)} />
    </>
  );
}
