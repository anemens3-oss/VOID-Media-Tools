import { Link } from 'react-router-dom';
import { useSeo } from '@/lib/seo';
import { useConsent } from '@/components/ads/ConsentContext';
import { Button } from '@/components/ui/Button';
import { YandexAdBlock } from '@/components/ads/YandexAdBlock';
import { YANDEX_ADS_INFO_BLOCK_ID } from '@/config/ads';

export function PrivacyPage() {
  const { openSettings } = useConsent();

  useSeo({
    title: 'Политика конфиденциальности — VOID Media Tools',
    description: 'Принципы конфиденциальности VOID Media Tools: локальная обработка файлов, отсутствие аккаунтов и управление согласием на рекламу.',
    canonicalPath: '/privacy',
  });

  return (
    <article className="mx-auto max-w-[780px] px-4 sm:px-6 lg:px-8 py-14 sm:py-20 space-y-8 text-sm leading-relaxed text-[#C8D0DB]">
      <header className="border-b border-[#1E242E] pb-8">
        <p className="font-[var(--font-mono)] text-xs uppercase tracking-[0.16em] text-[#4C8DFF]">
          Правовая информация
        </p>
        <h1 className="mt-3 font-[var(--font-display)] text-4xl font-semibold tracking-[-0.03em] text-[#F4F6F8]">
          Политика конфиденциальности
        </h1>
        <p className="mt-2 text-xs text-[#626B78]">Последнее обновление: декабрь 2026</p>
      </header>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          1. Локальная обработка файлов
        </h2>
        <p>
          Инструменты изображений, аудио и видео в VOID Media Tools обрабатывают ваши локальные файлы прямо в браузере (Canvas API, Web Audio API, FFmpeg.wasm). Ваши личные файлы не загружаются на серверы VOID без вашего явного действия.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          2. Отсутствие аккаунтов и паролей
        </h2>
        <p>
          Мы не требуем регистрацию, email, пароли или cookies авторизации из социальных сетей для использования сайта.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          3. Рекламная сеть Яндекса (РСЯ) и GDPR
        </h2>
        <p>
          Сайт может отображать рекламные блоки Рекламной сети Яндекса (РСЯ) только при активной конфигурации владельцем сайта и <strong>только после вашего явного согласия</strong> на использование рекламных технологий (требование GDPR для пользователей из ЕС и других юрисдикций). Вы можете отозвать или изменить согласие в любой момент.
        </p>
        <div className="pt-1 flex flex-wrap gap-2.5">
          <Button variant="secondary" size="sm" onClick={openSettings}>
            Настройки cookies и рекламы
          </Button>
          <Link
            to="/cookies"
            className="inline-flex h-8 items-center rounded-lg border border-[#252B34] bg-[#101216] px-3 text-xs font-medium text-[#C8D0DB] hover:text-[#F4F6F8] transition-colors"
          >
            Политика использования cookies
          </Link>
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          4. Сетевые запросы по ссылкам
        </h2>
        <p>
          При анализе и загрузке медиа по ссылке запрос передаётся к настроенному серверу обработки или напрямую к источнику файла. Временные файлы на сервере удаляются автоматически после завершения задачи или по истечении срока хранения.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="font-[var(--font-display)] text-lg font-medium text-[#F4F6F8]">
          5. Временная память браузера
        </h2>
        <p>
          Объектные URL и буферы, создаваемые при локальной обработке, существуют только во вкладке браузера и освобождаются при сбросе инструмента или закрытии страницы.
        </p>
      </section>

      <YandexAdBlock blockId={YANDEX_ADS_INFO_BLOCK_ID} minHeight={90} />
    </article>
  );
}
