import { useEffect, useRef, useState } from 'react';
import { isYandexAdSlotConfigured } from '@/config/ads';
import { loadYandexContextScript } from './yandexLoader';
import { useConsent } from './ConsentContext';
import { useI18n } from '@/i18n/I18nContext';

export interface YandexAdBlockProps {
  /** Реальный идентификатор блока из кабинета РСЯ, например `R-A-20754527-1` */
  blockId: string;
  /** Минимальная высота (применяется только после успешного onRender, чтобы не оставлять пустых рамок) */
  minHeight?: number;
  /** Обязательное постоянное место (например, перед футером) */
  mandatory?: boolean;
  className?: string;
}

/**
 * Адаптивный рекламный блок РСЯ:
 * - использует официальный `Ya.Context.AdvManager.render` и единый загрузчик `context.js`;
 * - использует точный ID контейнера `yandex_rtb_<blockId>`;
 * - загружается строго после согласия пользователя (GDPR / cookies);
 * - диагностирует `onRender` и `onError` в консоли;
 * - не оставляет больших пустых отступов при отсутствии рекламы или блокировщике.
 */
export function YandexAdBlock({
  blockId,
  minHeight = 0,
  mandatory = false,
  className = '',
}: YandexAdBlockProps) {
  const { consent } = useConsent();
  const { lang } = useI18n();
  const containerId = `yandex_rtb_${blockId}`;

  const wrapperRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [rendered, setRendered] = useState(false);
  const [failed, setFailed] = useState(false);
  const calledRef = useRef(false);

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
    if (!canLoadRealAd || !inView || calledRef.current) return;
    calledRef.current = true;

    let cancelled = false;
    void loadYandexContextScript().then((loaded) => {
      if (cancelled) return;
      if (!loaded) {
        console.warn(`[РСЯ] context.js не загружен для блока ${blockId}`);
        setFailed(true);
        return;
      }
      window.yaContextCb = window.yaContextCb || [];
      window.yaContextCb.push(() => {
        try {
          if (!window.Ya?.Context?.AdvManager) {
            console.warn(`[РСЯ] Ya.Context.AdvManager недоступен для блока ${blockId}`);
            setFailed(true);
            return;
          }
          // Не вызываем повторный render для уже отрендеренного контейнера при переходах SPA
          const target = document.getElementById(containerId);
          if (!target) {
            return;
          }
          window.Ya.Context.AdvManager.render({
            blockId,
            renderTo: containerId,
            onRender: (data) => {
              if (!cancelled) {
                setRendered(true);
                console.info(`[РСЯ] onRender (${blockId})`, data);
              }
            },
            onError: (err) => {
              if (!cancelled) {
                setFailed(true);
                console.warn(`[РСЯ] onError (${blockId})`, err);
              }
            },
          });
        } catch (err) {
          if (!cancelled) {
            setFailed(true);
            console.warn(`[РСЯ] ошибка вызова render (${blockId})`, err);
          }
        }
      });
    });

    return () => {
      cancelled = true;
    };
  }, [canLoadRealAd, inView, blockId, containerId]);

  // Если блок не настроен, нет согласия или произошла ошибка — не оставляем пустых контейнеров и отступов
  if (!canLoadRealAd || failed) {
    return null;
  }

  return (
    <div
      ref={wrapperRef}
      data-ad-slot={mandatory ? 'mandatory' : 'standard'}
      data-ad-block={blockId}
      data-ad-state={rendered ? 'rendered' : 'pending'}
      aria-label={lang === 'ru' ? 'Рекламный блок' : 'Advertisement'}
      className={`w-full overflow-hidden ${rendered ? 'rounded-xl border border-[#1E242E] bg-[#0B0D10] px-3 py-2.5' : ''} ${className}`}
    >
      {rendered && (
        <div className="mb-1.5 flex items-center justify-between">
          <span className="font-[var(--font-mono)] text-[10px] uppercase tracking-wider text-[#5F6775]">
            {lang === 'ru' ? 'Реклама' : 'Ad'}
          </span>
        </div>
      )}
      <div
        id={containerId}
        style={rendered && minHeight > 0 ? { minHeight: `${minHeight}px` } : undefined}
        className="flex w-full items-center justify-center overflow-hidden"
      />
    </div>
  );
}
