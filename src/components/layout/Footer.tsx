import { Link } from 'react-router-dom';
import { VoidLogo } from '@/components/brand/VoidLogo';
import { useI18n } from '@/i18n/I18nContext';
import { useConsent } from '@/components/ads/ConsentContext';

export function Footer() {
  const { lang, t } = useI18n();
  const { openSettings } = useConsent();

  return (
    <footer className="border-t border-[var(--void-border)] bg-[var(--void-surface)]">
      <div className="mx-auto max-w-[1320px] px-4 sm:px-6 py-12 sm:py-14">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="md:col-span-5">
            <Link to="/" className="inline-flex">
              <VoidLogo size={24} />
            </Link>
            <p className="mt-3.5 max-w-sm text-sm leading-relaxed text-[var(--void-fg-secondary)]">
              {t.footer.desc}
            </p>
            <div className="mt-4 inline-flex items-center gap-2 rounded-full border border-[var(--void-border)] bg-[var(--void-surface-muted)] px-3 py-1 text-[11px] text-[var(--void-fg-muted)]">
              <span className="h-1.5 w-1.5 rounded-full bg-[var(--void-accent)]" />
              {t.footer.pill}
            </div>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-8 md:col-span-7">
            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--void-fg)]">
                {t.footer.tools}
              </h4>
              <ul className="mt-3.5 space-y-2 text-sm text-[var(--void-fg-secondary)]">
                <li><Link to="/" className="hover:text-[var(--void-fg)] transition-colors">{t.nav.allTools}</Link></li>
                <li><Link to="/video" className="hover:text-[var(--void-fg)] transition-colors">{t.nav.video}</Link></li>
                <li><Link to="/audio" className="hover:text-[var(--void-fg)] transition-colors">{t.nav.audio}</Link></li>
                <li><Link to="/images" className="hover:text-[var(--void-fg)] transition-colors">{t.nav.images}</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--void-fg)]">
                {lang === 'ru' ? 'Популярное' : 'Popular'}
              </h4>
              <ul className="mt-3.5 space-y-2 text-sm text-[var(--void-fg-secondary)]">
                <li><Link to="/compress-image" className="hover:text-[var(--void-fg)] transition-colors">{lang === 'ru' ? 'Сжать изображение' : 'Compress Image'}</Link></li>
                <li><Link to="/png-to-jpg" className="hover:text-[var(--void-fg)] transition-colors">PNG → JPG</Link></li>
                <li><Link to="/jpg-to-png" className="hover:text-[var(--void-fg)] transition-colors">JPG → PNG</Link></li>
                <li><Link to="/webp-to-png" className="hover:text-[var(--void-fg)] transition-colors">WEBP → PNG</Link></li>
                <li><Link to="/mov-to-mp4" className="hover:text-[var(--void-fg)] transition-colors">MOV → MP4</Link></li>
                <li><Link to="/mp4-to-webm" className="hover:text-[var(--void-fg)] transition-colors">MP4 → WEBM</Link></li>
              </ul>
            </div>

            <div>
              <h4 className="text-xs font-medium uppercase tracking-wider text-[var(--void-fg)]">
                {t.footer.company}
              </h4>
              <ul className="mt-3.5 space-y-2 text-sm text-[var(--void-fg-secondary)]">
                <li><Link to="/about" className="hover:text-[var(--void-fg)] transition-colors">{t.nav.about}</Link></li>
                <li><Link to="/privacy" className="hover:text-[var(--void-fg)] transition-colors">{t.footer.privacy}</Link></li>
                <li><Link to="/cookies" className="hover:text-[var(--void-fg)] transition-colors">{lang === 'ru' ? 'Cookies' : 'Cookie Policy'}</Link></li>
                <li>
                  <button
                    type="button"
                    onClick={openSettings}
                    className="hover:text-[var(--void-fg)] transition-colors cursor-pointer text-left"
                  >
                    {lang === 'ru' ? 'Настройки согласия' : 'Consent settings'}
                  </button>
                </li>
                <li><Link to="/terms" className="hover:text-[var(--void-fg)] transition-colors">{t.footer.terms}</Link></li>
                <li><Link to="/contact" className="hover:text-[var(--void-fg)] transition-colors">{t.footer.contact}</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-10 flex flex-col gap-2 border-t border-[var(--void-border)] pt-5 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[var(--void-fg-muted)]">© 2026 VOID Media Tools</p>
          <p className="text-xs text-[var(--void-fg-muted)]">{t.footer.rights}</p>
        </div>
      </div>
    </footer>
  );
}
