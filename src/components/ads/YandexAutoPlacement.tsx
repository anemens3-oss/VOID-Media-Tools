import { useEffect, useRef } from 'react';
import { YANDEX_AUTO_PLACEMENT_ENABLED, YANDEX_AUTO_PLACEMENT_ID } from '@/config/ads';
import { useConsent } from './ConsentContext';
import { loadYandexAutoPlacement } from './yandexLoader';

/**
 * Монтируется ровно один раз на уровне корневого приложения (`App.tsx`).
 * Не пересоздаёт и не дублирует загрузчики при переходах между SPA-маршрутами.
 * Строго соблюдает согласие пользователя (GDPR / cookies).
 */
export function YandexAutoPlacement() {
  const { consent } = useConsent();
  const startedRef = useRef(false);

  const allowed =
    YANDEX_AUTO_PLACEMENT_ENABLED &&
    Boolean(YANDEX_AUTO_PLACEMENT_ID) &&
    consent.decided &&
    consent.adsAllowed;

  useEffect(() => {
    if (!allowed || startedRef.current) return;
    startedRef.current = true;
    void loadYandexAutoPlacement(YANDEX_AUTO_PLACEMENT_ID);
  }, [allowed]);

  return null;
}
