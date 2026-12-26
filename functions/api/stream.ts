import { classifyUrl } from '../lib/providers';
import {
  isAllowedMediaMime,
  MAX_REDIRECTS,
  MAX_STREAM_BYTES,
  sanitizeHeaderFilename,
  validatePublicUrl,
} from '../lib/security';

export const onRequestGet = async (context: { request: Request }): Promise<Response> => {
  const reqUrl = new URL(context.request.url);
  const rawTarget = reqUrl.searchParams.get('url') ?? '';

  const check = validatePublicUrl(rawTarget);
  if (!check.ok) {
    return new Response(check.reason, { status: 400 });
  }

  const provider = classifyUrl(check.url);
  if (provider.restricted) {
    return new Response(provider.reason || 'Source is restricted.', { status: 403 });
  }

  let current = check.url;
  let upstream: Response | null = null;

  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const res = await fetch(current.toString(), {
      method: 'GET',
      redirect: 'manual',
    });

    if (res.status >= 300 && res.status < 400) {
      const loc = res.headers.get('location');
      if (!loc) return new Response('Invalid redirect.', { status: 502 });
      const next = new URL(loc, current);
      const nextCheck = validatePublicUrl(next.toString());
      if (!nextCheck.ok) {
        return new Response(`Blocked redirect: ${nextCheck.reason}`, { status: 403 });
      }
      current = nextCheck.url;
      continue;
    }

    upstream = res;
    break;
  }

  if (!upstream) {
    return new Response('Too many redirects.', { status: 502 });
  }

  if (!upstream.ok) {
    return new Response(`Upstream error HTTP ${upstream.status}`, { status: 502 });
  }

  const contentType = (upstream.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
  if (!isAllowedMediaMime(contentType)) {
    return new Response('Upstream did not return a permitted media MIME type.', { status: 415 });
  }

  const len = Number(upstream.headers.get('content-length') || 0);
  if (len > MAX_STREAM_BYTES) {
    return new Response('File exceeds 100 MB streaming limit.', { status: 413 });
  }

  const fileName = sanitizeHeaderFilename(
    current.pathname.split('/').filter(Boolean).pop() || 'void-media',
    'void-media',
  );

  const headers = new Headers();
  headers.set('Content-Type', contentType);
  headers.set('Content-Disposition', `attachment; filename="${fileName}"`);
  headers.set('X-Content-Type-Options', 'nosniff');
  headers.set('Cache-Control', 'no-store');
  if (len > 0) headers.set('Content-Length', String(len));

  // Stream directly to the client with zero full-file RAM buffering
  return new Response(upstream.body, {
    status: 200,
    headers,
  });
};
