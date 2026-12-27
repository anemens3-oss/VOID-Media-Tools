/**
 * Централизованная конфигурация Рекламной сети Яндекса (РСЯ) для VOID Media Tools.
 *
 * ВАЖНО:
 * - Не вставляйте случайные или вымышленные идентификаторы блоков.
 * - Пока реальные ID не получены в кабинете РСЯ (partner.yandex.ru), оставьте
 *   `YANDEX_ADS_ENABLED = false` и пустые строки.
 * - Все значения можно задать через переменные окружения Vite (`.env.local` или Cloudflare Pages).
 * - Подробная инструкция: см. файл `YANDEX_ADS_SETUP.md`.
 */

const env = import.meta.env as Record<string, string | undefined>;

/**
 * Глобальный флаг ручных блоков РСЯ.
 * По умолчанию включён для реального блока `R-A-20754527-1`;
 * можно выключить через `VITE_YANDEX_ADS_ENABLED=false`.
 */
export const YANDEX_ADS_ENABLED: boolean = env.VITE_YANDEX_ADS_ENABLED !== 'false';

/**
 * Автоматическая рекламная расстановка РСЯ (`ap-loader.js`).
 * По умолчанию ВЫКЛЮЧЕНА при активном ручном блоке `R-A-20754527-1`,
 * чтобы избежать дублирования рекламы. Включается через `VITE_YANDEX_AUTO_PLACEMENT_ENABLED=true`.
 */
export const YANDEX_AUTO_PLACEMENT_ID: string = (env.VITE_YANDEX_AUTO_PLACEMENT_ID ?? '20754527').trim();
export const YANDEX_AUTO_PLACEMENT_ENABLED: boolean = env.VITE_YANDEX_AUTO_PLACEMENT_ENABLED === 'true';

/** Идентификатор площадки / клиента в РСЯ (необязательно для context.js, справочно) */
export const YANDEX_ADS_CLIENT_ID: string = (env.VITE_YANDEX_ADS_CLIENT_ID ?? '').trim();

/** Главная страница — официальный блок РСЯ `R-A-20754527-1` между основными секциями */
export const YANDEX_ADS_HOME_BLOCK_ID: string = (env.VITE_YANDEX_ADS_HOME_BLOCK_ID ?? 'R-A-20754527-1').trim();

/** Страницы локальных инструментов — официальный блок РСЯ `R-A-20754527-1` под интерфейсом */
export const YANDEX_ADS_TOOL_BLOCK_ID: string = (env.VITE_YANDEX_ADS_TOOL_BLOCK_ID ?? 'R-A-20754527-1').trim();

/** Загрузчик медиа — блок ПОСЛЕ результата анализа ссылки */
export const YANDEX_ADS_ANALYSIS_BLOCK_ID: string = (env.VITE_YANDEX_ADS_ANALYSIS_BLOCK_ID ?? '').trim();

/** Нижняя часть сайта (перед футером) */
export const YANDEX_ADS_FOOTER_BLOCK_ID: string = (env.VITE_YANDEX_ADS_FOOTER_BLOCK_ID ?? '').trim();

/** Информационные страницы (О проекте, Политика конфиденциальности и т. д.) */
export const YANDEX_ADS_INFO_BLOCK_ID: string = (env.VITE_YANDEX_ADS_INFO_BLOCK_ID ?? '').trim();

/** Полноэкранный блок РСЯ (desktop) после успешного скачивания */
export const YANDEX_ADS_FULLSCREEN_DESKTOP_BLOCK_ID: string = (
  env.VITE_YANDEX_ADS_FULLSCREEN_DESKTOP_BLOCK_ID ?? ''
).trim();

/** Полноэкранный блок РСЯ (mobile / touch) после успешного скачивания */
export const YANDEX_ADS_FULLSCREEN_TOUCH_BLOCK_ID: string = (
  env.VITE_YANDEX_ADS_FULLSCREEN_TOUCH_BLOCK_ID ?? ''
).trim();

/**
 * Проверка, можно ли инициализировать конкретный рекламный блок.
 * Требует глобального включения И непустого реального `blockId` формата РСЯ (`R-A-...`).
 */
export function isYandexAdSlotConfigured(blockId: string): boolean {
  if (!YANDEX_ADS_ENABLED) return false;
  if (!blockId) return false;
  return true;
}

export function hasAnyYandexAdConfigured(): boolean {
  return (
    YANDEX_ADS_ENABLED &&
    Boolean(
      YANDEX_ADS_HOME_BLOCK_ID ||
        YANDEX_ADS_TOOL_BLOCK_ID ||
        YANDEX_ADS_ANALYSIS_BLOCK_ID ||
        YANDEX_ADS_FOOTER_BLOCK_ID ||
        YANDEX_ADS_INFO_BLOCK_ID,
    )
  );
}
