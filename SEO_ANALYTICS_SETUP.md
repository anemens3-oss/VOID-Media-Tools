# Подключение SEO-панелей и аналитики — VOID Media Tools

> Никакие идентификаторы, счётчики или токены в код не вставлены. Подключайте аналитику **только после публикации сайта на реальном домене (HTTPS)** и с учётом согласия пользователя на cookies (GDPR).

---

## 1. Google Search Console (бесплатно)
1. Откройте https://search.google.com/search-console/
2. Выберите тип ресурса **URL prefix** (например, `https://<ваш-проект>.pages.dev` или ваш домен).
3. Подтвердите права (HTML-файл в папку `public/` или мета-тег в `index.html`).
4. В разделе **Sitemaps** отправьте: `sitemap.xml`.
5. Проверьте индексацию ключевых страниц: `/youtube-downloader`, `/youtube-to-mp3`, `/pinterest-downloader`, `/video-converter`, `/mp4-to-mp3`, `/mov-to-mp4`, `/image-converter`, `/image-upscaler`, `/video-upscaler`, `/guides`.

## 2. Яндекс Вебмастер (бесплатно)
1. Откройте https://webmaster.yandex.ru/
2. Добавьте сайт и подтвердите права (HTML-файл или мета-тег `<meta name="yandex-verification" content="..." />` в `index.html`).
3. В разделе **Индексирование → Файлы Sitemap** добавьте `https://<ваш-домен>/sitemap.xml`.
4. В разделе **Инструменты → Анализ robots.txt** убедитесь, что `/api/` закрыт, а все основные страницы открыты.
5. **Ограничение SPA (React + Vite):** Яндекс может индексировать клиентские JS-страницы медленнее, чем статический HTML. После публикации рекомендуется настроить build-time prerendering.

## 3. Google Analytics 4 (после согласия на cookies)
1. Создайте бесплатный ресурс на https://analytics.google.com/ и получите **Measurement ID** (`G-XXXXXXXXXX`).
2. Загружайте `gtag.js` **только после проверки согласия** через `useConsent()` из `src/components/ads/ConsentContext.tsx` (не вставляйте скрипт напрямую в `index.html` без проверки GDPR).

## 4. Яндекс Метрика (после согласия на cookies)
1. Создайте бесплатный счётчик на https://metrika.yandex.ru/ и получите **номер счётчика**.
2. Подключайте скрипт `mc.yandex.ru/metrika/tag.js` **только после получения согласия** в `ConsentContext.tsx`.

## 5. Проверка canonical и `VITE_SITE_URL`
В коде (`src/lib/seo.ts`), `public/robots.txt` и `public/sitemap.xml` по умолчанию уже указан ваш текущий адрес:
```env
VITE_SITE_URL=https://void-media-tools.anemens3.workers.dev
```
Если в будущем подключите собственный домен — обновите `VITE_SITE_URL` в Cloudflare Workers Builds и домен в `public/robots.txt` и `public/sitemap.xml`.

> **Важно про `workers.dev`:** для бесплатного поддомена `workers.dev` подтверждение прав в Google Search Console и Яндекс Вебмастере выполняется через HTML-файл (в `public/`) или мета-тег в `index.html`. DNS-верификация доступна только на собственном домене. Индексация и позиции в поиске не гарантируются.
