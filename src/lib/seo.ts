import { useEffect } from 'react';

export interface SeoOptions {
  title: string;
  description: string;
  canonicalPath?: string;
  noindex?: boolean;
  jsonLd?: Record<string, unknown> | Array<Record<string, unknown>>;
}

const DEFAULT_ORIGIN = (
  (import.meta.env.VITE_SITE_URL as string | undefined) ?? 'https://void-media-tools.anemens3.workers.dev'
).replace(/\/+$/, '');

function upsertMeta(selector: string, attrs: Record<string, string>) {
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!el) {
    el = document.createElement('meta');
    document.head.appendChild(el);
  }
  Object.entries(attrs).forEach(([k, v]) => el!.setAttribute(k, v));
}

export function useSeo({ title, description, canonicalPath, noindex = false, jsonLd }: SeoOptions) {
  useEffect(() => {
    const fullTitle = title.includes('VOID') ? title : `${title} — VOID Media Tools`;
    document.title = fullTitle;

    const path = canonicalPath ?? window.location.pathname;
    const normalizedPath = path === '/' ? '/' : path.replace(/\/+$/, '');
    const href = `${DEFAULT_ORIGIN}${normalizedPath === '/' ? '' : normalizedPath}`;

    upsertMeta('meta[name="description"]', { name: 'description', content: description });
    upsertMeta('meta[name="robots"]', {
      name: 'robots',
      content: noindex ? 'noindex, nofollow' : 'index, follow',
    });
    upsertMeta('meta[property="og:title"]', { property: 'og:title', content: fullTitle });
    upsertMeta('meta[property="og:description"]', { property: 'og:description', content: description });
    upsertMeta('meta[property="og:url"]', { property: 'og:url', content: href });
    upsertMeta('meta[property="og:type"]', { property: 'og:type', content: 'website' });
    upsertMeta('meta[property="og:site_name"]', { property: 'og:site_name', content: 'VOID Media Tools' });
    upsertMeta('meta[property="og:locale"]', { property: 'og:locale', content: 'ru_RU' });
    upsertMeta('meta[name="twitter:title"]', { name: 'twitter:title', content: fullTitle });
    upsertMeta('meta[name="twitter:description"]', { name: 'twitter:description', content: description });

    let link = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!link) {
      link = document.createElement('link');
      link.setAttribute('rel', 'canonical');
      document.head.appendChild(link);
    }
    link.setAttribute('href', href);

    // Replace page-level structured data cleanly
    document.head.querySelectorAll('script[data-void-ld="true"]').forEach((n) => n.remove());
    if (jsonLd) {
      const items = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
      for (const item of items) {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.setAttribute('data-void-ld', 'true');
        script.textContent = JSON.stringify(item);
        document.head.appendChild(script);
      }
    }
  }, [title, description, canonicalPath, noindex, jsonLd]);
}

export function getCanonicalOrigin(): string {
  return DEFAULT_ORIGIN;
}
