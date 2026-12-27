import { useSeo } from '@/lib/seo';
import { useConsent } from '@/components/ads/ConsentContext';
import { Button } from '@/components/ui/Button';
import { YandexAdBlock } from '@/components/ads/YandexAdBlock';
import { YANDEX_ADS_INFO_BLOCK_ID } from '@/config/ads';

export function CookiesPage() {
  const { consent, openSettings } = useConsent();
  useSeo({
    title: 'Политика использования cookies — VOID Media Tools',
    description: 'Какие локальные настройки и cookies используются в VOID Media Tools и как управлять согласием на рекламу РСЯ.',
    canonicalPath: '/cookies',
  });

  return (
    <article className="mx-auto max-w-[780px] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8 text-sm leading-relaxed text-[#C8D0DB]">
      <header className="border-b border-[#1E242E] pb-8">
        <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
          Правовая информация
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          Политика использования cookies
        </h1>
        <p className="mt-2 text-xs text-[#626B78]">Последнее обновление: декабрь 2026</p>
      </header>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          1. Необходимые локальные данные
        </h2>
        <p>
          Для базовой работы сайта мы используем только локальное хранилище браузера (<code className="font-[var(--font-mono)] text-xs text-[#E2E8F0]">localStorage</code>):
        </p>
        <ul className="list-disc pl-5 space-y-1 text-[#969DA8]">
          <li><code className="font-[var(--font-mono)] text-xs text-[#E2E8F0]">void_cookie_consent_v1</code> — ваш выбор согласия на cookies и рекламные скрипты.</li>
          <li>Выбранный язык интерфейса (<code className="font-[var(--font-mono)] text-xs text-[#E2E8F0]">ru</code> / <code className="font-[var(--font-mono)] text-xs text-[#E2E8F0]">en</code>).</li>
          <li>Локальная история недавно проанализированных ссылок (хранится только у вас в браузере, можно очистить в любой момент).</li>
        </ul>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          2. Рекламные технологии (Рекламная сеть Яндекса)
        </h2>
        <p>
          Для пользователей из ЕС и других регионов, где требуется предварительное согласие, официальный скрипт Рекламной сети Яндекса (<code className="font-[var(--font-mono)] text-xs text-[#E2E8F0]">yandex.ru/ads/system/context.js</code>) <strong>не загружается</strong> до вашего явного согласия. При разрешении рекламы Яндекс может использовать собственные идентификаторы и файлы cookies в соответствии со своей{' '}
          <a
            href="https://yandex.ru/legal/confidential/"
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#4C8DFF] hover:underline"
          >
            Политикой конфиденциальности
          </a>.
        </p>
      </section>

      <section className="space-y-4 rounded-xl border border-[#252B34] bg-[#101216] p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <p className="font-medium text-[#F4F6F8]">Текущий статус согласия</p>
            <p className="mt-0.5 text-xs text-[#969DA8]">
              {!consent.decided
                ? 'Выбор ещё не сделан (рекламные скрипты заблокированы).'
                : consent.adsAllowed
                  ? 'Рекламные cookies разрешены.'
                  : 'Разрешены только необходимые локальные настройки (реклама отключена).'}
            </p>
          </div>
          <Button variant="secondary" size="sm" onClick={openSettings}>
            Изменить настройки согласия
          </Button>
        </div>
      </section>

      <YandexAdBlock blockId={YANDEX_ADS_INFO_BLOCK_ID} minHeight={90} />
    </article>
  );
}
