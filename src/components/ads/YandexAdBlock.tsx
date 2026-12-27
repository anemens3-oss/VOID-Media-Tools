import { useEffect, useId, useRef, useState } from 'react';
import { isYandexAdSlotConfigured } from '@/config/ads';
import { loadYandexContextScript } from './yandexLoader';
import { useConsent } from './ConsentContext';
import { useI18n } from '@/i18n/I18nContext';

export interface YandexAdBlockProps {
  /** Реальный идентификатор блока из кабинета РСЯ, например `R-A-123456-1` */
  blockId: string;
  /** Минимальная высота для резервирования места и предотвращения скачков CLS */
  minHeight?: number;
  /** Обязательное постоянное место (например, перед футером) */
  mandatory?: boolean;
  className?: string;
}

const IS_DEV = import.meta.env.DEV;

/**
 * Адаптивный рекламный блок РСЯ:
 * - место всегда сохраняется в структуре страницы при `mandatory`;
 * - реальный скрипт `context.js` загружается ТОЛЬКО при наличии реального ID и согласия пользователя;
 * - в режиме разработки (`DEV`) без реального ID показывает пустое зарезервированное пространство (без фиктивной рекламы);
 * - в production без ID не выдаёт пустой блок за загруженную рекламу.
 */
export function YandexAdBlock({
  blockId,
  minHeight = 96,
  mandatory = false,
  className = '',
}: YandexAdBlockProps) {
  const { consent } = useConsent();
  const { lang } = useI18n();
  const reactId = useId().replace(/:/g, '');
  const containerId = `yandex_rtb_${blockId || 'reserved'}_${reactId}`;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [failed, setFailed] = useState(false);
  const renderedRef = useRef(false);

  const isConfigured = isYandexAdSlotConfigured(blockId);
  const canLoadRealAd = isConfigured && consent.decided && consent.adsAllowed;

  useEffect(() => {
    if (!canLoadRealAd || inView) return;
    const el = wrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setInView(true);
      return;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: '250px 0px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [canLoadRealAd, inView]);

  useEffect(() => {
    if (!canLoadRealAd || !inView || renderedRef.current) return;
    renderedRef.current = true;

    let cancelled = false;
    void loadYandexContextScript().then((loaded) => {
      if (cancelled) return;
      if (!loaded) {
        setFailed(true);
        return;
      }
      window.yaContextCb = window.yaContextCb || [];
      window.yaContextCb.push(() => {
        try {
          if (!window.Ya?.Context?.AdvManager) {
            setFailed(true);
            return;
          }
          window.Ya.Context.AdvManager.render({
            blockId,
            renderTo: containerId,
            darkTheme: true,
            onError: () => {
              if (!cancelled) setFailed(true);
            },
          });
        } catch {
          if (!cancelled) setFailed(true);
        }
      });
    });

    return () => {
      cancelled = true;
    };
  }, [canLoadRealAd, inView, blockId, containerId]);

  // Реальная реклама с согласием
  if (canLoadRealAd && !failed) {
    return (
      <div
        ref={wrapperRef}
        data-ad-slot={mandatory ? 'mandatory' : 'standard'}
        data-ad-state="active"
        aria-label={lang === 'ru' ? 'Рекламный блок' : 'Advertisement'}
        className={`w-full rounded-xl border border-[#1E242E] bg-[#0B0D10] px-3 py-2.5 ${className}`}
      >
        <div className="mb-1.5 flex items-center justify-between">
          <span className="font-[var(--font-mono)] text-[10px] uppercase tracking-wider text-[#5F6775]">
            {lang === 'ru' ? 'Реклама' : 'Ad'}
          </span>
        </div>
        <div
          id={containerId}
          style={{ minHeight: `${minHeight}px` }}
          className="flex w-full items-center justify-center overflow-hidden"
        />
      </div>
    );
  }

  // В режиме разработки без реальных ID / согласия показываем пустое зарезервированное место (без фиктивной рекламы)
  if (IS_DEV) {
    return (
      <div
        data-ad-slot={mandatory ? 'mandatory' : 'standard'}
        data-ad-state="reserved-dev"
        aria-label={lang === 'ru' ? 'Зарезервированное рекламное место' : 'Reserved ad slot'}
        className={`w-full rounded-xl border border-dashed border-[#252B34] bg-[#0B0D10]/60 px-3 py-2.5 ${className}`}
      >
        <div className="mb-1.5 flex items-center justify-between">
          <span className="font-[var(--font-mono)] text-[10px] uppercase tracking-wider text-[#5F6775]">
            {lang === 'ru' ? 'Реклама' : 'Ad'}
          </span>
          <span className="font-[var(--font-mono)] text-[10px] text-[#4B5360]">
            {!isConfigured
              ? lang === 'ru'
                ? 'Место зарезервировано (РСЯ ID не задан)'
                : 'Slot reserved (no RTB ID)'
              : lang === 'ru'
                ? 'Ожидает согласия на рекламные cookies'
                : 'Awaiting ad consent'}
          </span>
        </div>
        <div style={{ minHeight: `${minHeight}px` }} className="w-full" />
      </div>
    );
  }

  // В production без реального ID или согласия не выдаём пустой блок за загруженную рекламу
  return <div data-ad-slot={mandatory ? 'mandatory' : 'standard'} data-ad-state="inactive" className="hidden" />;
}
