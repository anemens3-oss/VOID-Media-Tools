import { classifyUrl } from '../lib/providers';
import {
  isAllowedMediaMime,
  MAX_REDIRECTS,
  MAX_STREAM_BYTES,
  sanitizeHeaderFilename,
  validatePublicUrl,
} from '../lib/security';

interface Env {}

async function safeFollowProbe(startUrl: URL): Promise<{ res: Response; finalUrl: string }> {
  let current = startUrl;
  for (let i = 0; i <= MAX_REDIRECTS; i++) {
    const res = await fetch(current.toString(), {
      method: 'HEAD',
      redirect: 'manual',
    });

    if (res.status >= 300 && res.status < 400) {
      const location = res.headers.get('location');
      if (!location) return { res, finalUrl: current.toString() };
      const nextParsed = new URL(location, current);
      const check = validatePublicUrl(nextParsed.toString());
      if (!check.ok) {
        throw new Error(`Blocked redirect target: ${check.reason}`);
      }
      current = check.url;
      continue;
    }

    if (res.status === 405 || res.status === 501) {
      const getRes = await fetch(current.toString(), {
        method: 'GET',
        headers: { Range: 'bytes=0-1' },
        redirect: 'manual',
      });
      return { res: getRes, finalUrl: current.toString() };
    }

    return { res, finalUrl: current.toString() };
  }
  throw new Error('Too many redirects.');
}

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
    },
  });
}

export const onRequestGet = async (context: { request: Request; env: Env }): Promise<Response> => {
  const reqUrl = new URL(context.request.url);
  const rawTarget = reqUrl.searchParams.get('url') ?? '';

  const check = validatePublicUrl(rawTarget);
  if (!check.ok) {
    return json({ status: 'error', error: check.reason }, 400);
  }

  const provider = classifyUrl(check.url);
  if (provider.restricted) {
    return json({
      status: 'restricted',
      providerId: provider.providerId,
      sourceName: provider.sourceName,
      subtype: provider.subtype,
      reason: provider.reason,
      platformRoute: provider.platformRoute,
      formats: [],
    });
  }

  try {
    const { res, finalUrl } = await safeFollowProbe(check.url);
    if (!res.ok) {
      return json({
        status: 'error',
        providerId: provider.providerId,
        sourceName: provider.sourceName,
        httpStatus: res.status,
        error: `Remote server responded with HTTP ${res.status}.`,
      }, 502);
    }

    const contentType = (res.headers.get('content-type') || '').split(';')[0].trim().toLowerCase();
    if (!isAllowedMediaMime(contentType)) {
      return json({
        status: 'not-media',
        providerId: provider.providerId,
        sourceName: provider.sourceName,
        httpStatus: res.status,
        contentType,
        error: `URL returned "${contentType || 'unknown'}" rather than a direct video, audio, or image file.`,
        formats: [],
      });
    }

    const rawRange = res.headers.get('content-range');
    let contentLength = Number(res.headers.get('content-length') || 0);
    if (rawRange) {
      const m = /\/(\d+)$/.exec(rawRange);
      if (m) contentLength = Number(m[1]);
    }

    const resolved = new URL(finalUrl);
    const lastPart = resolved.pathname.split('/').filter(Boolean).pop() || 'media';
    const fileName = sanitizeHeaderFilename(lastPart, 'void-media');
    const container = (fileName.includes('.') ? fileName.split('.').pop() : contentType.split('/')[1] || 'bin')!.toUpperCase();

    return json({
      status: 'ready',
      providerId: provider.providerId,
      sourceName: provider.sourceName,
      subtype: provider.subtype,
      httpStatus: res.status,
      finalUrl,
      contentType,
      contentLength: contentLength > 0 ? contentLength : undefined,
      streamable: contentLength === 0 || contentLength <= MAX_STREAM_BYTES,
      formats: [
        {
          id: `proxy-original-${container.toLowerCase()}`,
          label: `Original ${container}`,
          qualityLabel: 'Original · No re-encoding',
          container,
          mimeType: contentType,
          estimatedSizeBytes: contentLength > 0 ? contentLength : undefined,
          isOriginal: true,
          fileName,
          url: `/api/stream?url=${encodeURIComponent(finalUrl)}`,
        },
      ],
    });
  } catch (err) {
    return json(
      {
        status: 'error',
        error: err instanceof Error ? err.message : 'Probe failed.',
      },
      502,
    );
  }
};
