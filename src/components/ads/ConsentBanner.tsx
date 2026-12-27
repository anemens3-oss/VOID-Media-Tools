import { Link } from 'react-router-dom';
import { Cookie, X } from 'lucide-react';
import { useConsent } from './ConsentContext';
import { useI18n } from '@/i18n/I18nContext';
import { Button } from '@/components/ui/Button';

export function ConsentBanner() {
  const { consent, settingsOpen, acceptAds, rejectAds, closeSettings } = useConsent();
  const { lang } = useI18n();

  const visible = !consent.decided || settingsOpen;
  if (!visible) return null;

  return (
    <aside
      role="dialog"
      aria-label={lang === 'ru' ? 'Настройки cookies и рекламы' : 'Cookie and ad preferences'}
      className="fixed bottom-4 left-4 right-4 z-50 mx-auto max-w-[780px] rounded-xl border border-[#252B34] bg-[#101216]/95 p-4 shadow-2xl backdrop-blur-md"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-3">
          <Cookie className="mt-0.5 h-4 w-4 shrink-0 text-[#4C8DFF]" />
          <div className="space-y-1.5 text-xs leading-relaxed text-[#C8D0DB]">
            <p className="font-medium text-[#F4F6F8]">
              {lang === 'ru' ? 'Файлы cookies и реклама' : 'Cookies & advertising preferences'}
            </p>
            <p>
              {lang === 'ru' ? (
                <>
                  Мы используем необходимые настройки для работы сайта. Вы можете отказаться от персонализированных рекламных cookies — это не блокирует скачивание и не удаляет рекламные места со страниц. Подробнее:{' '}
                  <Link to="/privacy" className="text-[#4C8DFF] hover:underline">Политика конфиденциальности</Link>
                  {' и '}
                  <Link to="/cookies" className="text-[#4C8DFF] hover:underline">Политика cookies</Link>.
                </>
              ) : (
                <>
                  We store essential preferences required for the site to work. Declining personalized ad cookies never blocks downloads or removes ad placements from page layouts. Read our{' '}
                  <Link to="/privacy" className="text-[#4C8DFF] hover:underline">Privacy Policy</Link>
                  {' and '}
                  <Link to="/cookies" className="text-[#4C8DFF] hover:underline">Cookie Policy</Link>.
                </>
              )}
            </p>
          </div>
        </div>
        {consent.decided && (
          <button
            type="button"
            onClick={closeSettings}
            aria-label={lang === 'ru' ? 'Закрыть' : 'Close'}
            className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-[#626B78] hover:bg-[#1A1E26] hover:text-[#F4F6F8] cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <div className="mt-3.5 flex flex-wrap items-center justify-end gap-2">
        <Button variant="secondary" size="sm" onClick={rejectAds}>
          {lang === 'ru' ? 'Только необходимые' : 'Essential only'}
        </Button>
        <Button variant="accent" size="sm" onClick={acceptAds}>
          {lang === 'ru' ? 'Разрешить рекламу' : 'Allow ads'}
        </Button>
      </div>
    </aside>
  );
}
