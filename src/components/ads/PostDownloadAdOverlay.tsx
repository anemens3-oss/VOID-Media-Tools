import { useEffect, useState } from 'react';
import { X } from 'lucide-react';
import {
  YANDEX_ADS_FULLSCREEN_DESKTOP_BLOCK_ID,
  YANDEX_ADS_FULLSCREEN_TOUCH_BLOCK_ID,
  isYandexAdSlotConfigured,
} from '@/config/ads';
import { loadYandexContextScript } from './yandexLoader';
import { useConsent } from './ConsentContext';
import { useI18n } from '@/i18n/I18nContext';
import { Button } from '@/components/ui/Button';

const IS_DEV = import.meta.env.DEV;
const FULLSCREEN_EVENT = 'void:post-download-ad';

let isFullscreenActive = false;

/**
 * Вызывать ТОЛЬКО после полностью завершённого и успешного скачивания файла.
 * Никогда не вызывать при ошибке или отмене загрузки.
 */
export function triggerPostDownloadAd(): void {
  if (typeof window === 'undefined' || isFullscreenActive) return;
  window.dispatchEvent(new CustomEvent(FULLSCREEN_EVENT));
}

export function PostDownloadAdOverlay() {
  const { consent } = useConsent();
  const { lang } = useI18n();
  const [devOpen, setDevOpen] = useState(false);

  useEffect(() => {
    const handleTrigger = () => {
      if (isFullscreenActive) return;

      const isTouch = window.matchMedia?.('(pointer: coarse)').matches || window.innerWidth < 768;
      const blockId = isTouch
        ? YANDEX_ADS_FULLSCREEN_TOUCH_BLOCK_ID || YANDEX_ADS_FULLSCREEN_DESKTOP_BLOCK_ID
        : YANDEX_ADS_FULLSCREEN_DESKTOP_BLOCK_ID || YANDEX_ADS_FULLSCREEN_TOUCH_BLOCK_ID;

      const realAllowed = isYandexAdSlotConfigured(blockId) && consent.decided && consent.adsAllowed;

      // Официальный полноэкранный формат РСЯ (только при реальном ID и согласии)
      if (realAllowed) {
        isFullscreenActive = true;
        void loadYandexContextScript().then((loaded) => {
          if (!loaded) {
            isFullscreenActive = false;
            return;
          }
          window.yaContextCb = window.yaContextCb || [];
          window.yaContextCb.push(() => {
            try {
              const mgr = window.Ya?.Context?.AdvManager;
              if (!mgr) {
                isFullscreenActive = false;
                return;
              }
              const platform = mgr.getPlatform ? mgr.getPlatform() : isTouch ? 'touch' : 'desktop';
              const targetBlockId =
                platform === 'touch'
                  ? YANDEX_ADS_FULLSCREEN_TOUCH_BLOCK_ID || blockId
                  : YANDEX_ADS_FULLSCREEN_DESKTOP_BLOCK_ID || blockId;
              mgr.render({
                blockId: targetBlockId,
                type: 'fullscreen',
                platform,
                onClose: () => {
                  isFullscreenActive = false;
                },
                onError: () => {
                  isFullscreenActive = false;
                },
              });
            } catch {
              isFullscreenActive = false;
            }
          });
        });
        return;
      }

      // В режиме разработки без реальных ID открываем пустой зарезервированный экран для проверки UX (без фиктивной рекламы)
      if (IS_DEV) {
        isFullscreenActive = true;
        setDevOpen(true);
      }
    };

    window.addEventListener(FULLSCREEN_EVENT, handleTrigger);
    return () => window.removeEventListener(FULLSCREEN_EVENT, handleTrigger);
  }, [consent.decided, consent.adsAllowed]);

  useEffect(() => {
    if (!devOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        isFullscreenActive = false;
        setDevOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [devOpen]);

  if (!devOpen) return null;

  const handleClose = () => {
    isFullscreenActive = false;
    setDevOpen(false);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={lang === 'ru' ? 'Полноэкранный рекламный блок' : 'Fullscreen advertisement'}
      data-ad-slot="post-download-fullscreen"
      data-ad-state="reserved-dev"
      className="fixed inset-0 z-[100] flex flex-col justify-between bg-[#08090B]/98 p-4 sm:p-6 backdrop-blur-md"
    >
      <div className="flex items-center justify-between gap-4 border-b border-[#1E242E] pb-3">
        <span className="font-[var(--font-mono)] text-xs uppercase tracking-wider text-[#9098A6]">
          {lang === 'ru' ? 'Реклама' : 'Ad'}
        </span>
        <Button
          variant="secondary"
          size="sm"
          onClick={handleClose}
          iconLeft={<X className="h-4 w-4" />}
        >
          {lang === 'ru' ? 'Закрыть' : 'Close'}
        </Button>
      </div>

      <div className="mx-auto my-auto flex w-full max-w-2xl flex-col items-center justify-center rounded-2xl border border-dashed border-[#252B34] bg-[#0B0D10] px-6 py-16 text-center">
        <p className="text-sm font-medium text-[#C8D0DB]">
          {lang === 'ru'
            ? 'Полноэкранное рекламное место РСЯ (режим разработки)'
            : 'Fullscreen Yandex RTB ad slot (development mode)'}
        </p>
        <p className="mt-2 max-w-md text-xs leading-relaxed text-[#626B78]">
          {lang === 'ru'
            ? 'После добавления реальных ID (VITE_YANDEX_ADS_FULLSCREEN_DESKTOP_BLOCK_ID / TOUCH_BLOCK_ID) и согласия пользователя здесь отображается официальный полноэкранный блок РСЯ. Фиктивные объявления не показываются.'
            : 'Once real RTB block IDs are configured and ad consent is granted, the official Yandex RTB fullscreen unit renders here. No fake ads are shown.'}
        </p>
      </div>

      <div className="flex justify-center pt-3">
        <Button variant="primary" size="sm" onClick={handleClose}>
          {lang === 'ru' ? 'Вернуться к сайту' : 'Return to site'}
        </Button>
      </div>
    </div>
  );
}
