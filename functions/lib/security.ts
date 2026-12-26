const ALLOWED_MEDIA_PREFIXES = ['video/', 'audio/', 'image/'];

const BLOCKED_HOSTNAMES = new Set([
  'localhost',
  '127.0.0.1',
  '0.0.0.0',
  '::1',
  '[::1]',
  'metadata.google.internal',
  'metadata.goog',
  '169.254.169.254',
]);

function isPrivateIpv4(host: string): boolean {
  const m = /^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})$/.exec(host);
  if (!m) return false;
  const [a, b, c, d] = [Number(m[1]), Number(m[2]), Number(m[3]), Number(m[4])];
  if ([a, b, c, d].some((n) => n < 0 || n > 255)) return true;
  if (a === 0 || a === 10 || a === 127) return true;
  if (a === 169 && b === 254) return true; // link-local / cloud metadata
  if (a === 172 && b >= 16 && b <= 31) return true;
  if (a === 192 && b === 168) return true;
  if (a === 100 && b >= 64 && b <= 127) return true; // CGNAT
  return false;
}

function isBlockedIpv6(host: string): boolean {
  const h = host.toLowerCase().replace(/^\[|\]$/g, '');
  if (!h.includes(':')) return false;
  if (h === '::1' || h === '::') return true;
  if (h.startsWith('fe80:')) return true; // link-local
  if (h.startsWith('fc') || h.startsWith('fd')) return true; // ULA private
  return false;
}

export function validatePublicUrl(raw: string): { ok: true; url: URL } | { ok: false; reason: string } {
  const trimmed = raw.trim();
  if (!trimmed) return { ok: false, reason: 'URL is required.' };
  if (trimmed.length > 2048) return { ok: false, reason: 'URL exceeds maximum length (2048).' };

  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { ok: false, reason: 'Invalid URL format. Include https:// or http://.' };
  }

  if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') {
    return { ok: false, reason: 'Only http:// and https:// protocols are allowed.' };
  }

  const host = parsed.hostname.toLowerCase();
  if (!host) return { ok: false, reason: 'Missing hostname.' };

  if (
    BLOCKED_HOSTNAMES.has(host) ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    isPrivateIpv4(host) ||
    isBlockedIpv6(host)
  ) {
    return { ok: false, reason: 'Private, loopback, and metadata addresses are blocked for security.' };
  }

  return { ok: true, url: parsed };
}

export function isAllowedMediaMime(mime: string): boolean {
  const base = mime.split(';')[0].trim().toLowerCase();
  return ALLOWED_MEDIA_PREFIXES.some((prefix) => base.startsWith(prefix));
}

export function sanitizeHeaderFilename(name: string, fallback = 'void-media'): string {
  const cleaned = name
    .replace(/[<>:"/\\|?*\u0000-\u001F]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^[.-]+|[.-]+$/g, '')
    .slice(0, 96);
  return cleaned || fallback;
}

export const MAX_STREAM_BYTES = 100 * 1024 * 1024; // 100 MB Worker streaming ceiling
export const MAX_REDIRECTS = 4;
