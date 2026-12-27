"""SSRF-hardened URL validation (with DNS resolution) and sliding-window rate limiting.

Patterns adapted from YTDL-UI (MIT License, Copyright (c) 2026 JustAyden and dash1101).
"""

from __future__ import annotations

import http.client
import ipaddress
import socket
import ssl
import threading
import time
from collections import defaultdict, deque
from urllib.parse import urljoin, urlparse

MAX_URL_LENGTH = 2048


class URLRejected(ValueError):
    """Raised when a URL fails safety checks. Safe to display to clients."""


def _is_public_ip(ip: ipaddress.IPv4Address | ipaddress.IPv6Address) -> bool:
    if isinstance(ip, ipaddress.IPv6Address):
        mapped = ip.ipv4_mapped or ip.sixtofour
        if mapped is not None:
            ip = mapped
    return ip.is_global and not ip.is_multicast and not ip.is_reserved


def resolve_host(host: str, port: int) -> list[str]:
    infos = socket.getaddrinfo(host, port, type=socket.SOCK_STREAM)
    return sorted({info[4][0] for info in infos})


def validate_public_url(url: str, *, resolve: bool = True) -> str:
    """Validate and normalize a public HTTP(S) URL.

    Blocks non-HTTP(S) schemes, embedded credentials, loopback, private RFC1918,
    link-local/cloud metadata (169.254.169.254), CGNAT, IPv6 ULA/mapped loopback,
    and hostnames resolving to any non-global IP.
    """
    raw = (url or "").strip()
    if not raw:
        raise URLRejected("Paste a URL first.")
    if len(raw) > MAX_URL_LENGTH:
        raise URLRejected("URL exceeds maximum allowed length.")
    if any(c.isspace() for c in raw) or any(ord(c) < 32 for c in raw):
        raise URLRejected("Invalid characters in URL.")

    try:
        parsed = urlparse(raw)
        port = parsed.port
    except ValueError:
        raise URLRejected("Invalid URL syntax.") from None

    if parsed.scheme not in ("http", "https"):
        raise URLRejected("Only http:// and https:// URLs are supported.")
    if parsed.username or parsed.password:
        raise URLRejected("URLs containing embedded credentials are not allowed.")

    host = (parsed.hostname or "").rstrip(".")
    if not host:
        raise URLRejected("URL is missing a hostname.")

    try:
        literal = ipaddress.ip_address(host.strip("[]"))
    except ValueError:
        literal = None

    if literal is not None:
        if not _is_public_ip(literal):
            raise URLRejected("Private, loopback, and reserved IP addresses are blocked.")
    else:
        lower = host.lower()
        if lower == "localhost" or lower.endswith((".localhost", ".local", ".internal", ".lan", ".home.arpa")):
            raise URLRejected("Private and local hostnames are blocked.")
        if resolve:
            try:
                addrs = resolve_host(host, port or (443 if parsed.scheme == "https" else 80))
            except (socket.gaierror, UnicodeError, OSError):
                raise URLRejected(f"Could not resolve hostname '{host}'.") from None
            for addr in addrs:
                try:
                    ip = ipaddress.ip_address(addr.split("%", 1)[0])
                except ValueError:
                    raise URLRejected("Resolved address is invalid.") from None
                if not _is_public_ip(ip):
                    raise URLRejected("URL resolves to a private or reserved IP address.")

    return raw


def sanitize_filename(name: str, fallback: str = "void-media") -> str:
    cleaned = "".join(c for c in name if c not in r'\/:*?"<>|' and ord(c) >= 32).strip()
    cleaned = " ".join(cleaned.split())[:110].strip(" .")
    return cleaned or fallback


class RateLimiter:
    """Thread-safe sliding-window rate limiter keyed by (bucket, client_ip)."""

    def __init__(self, window_sec: float = 60.0):
        self.window = window_sec
        self._hits: dict[tuple[str, str], deque[float]] = defaultdict(deque)
        self._lock = threading.Lock()

    def allow(self, bucket: str, client: str, limit: int) -> bool:
        if limit <= 0:
            return True
        now = time.monotonic()
        with self._lock:
            q = self._hits[(bucket, client)]
            while q and now - q[0] >= self.window:
                q.popleft()
            if len(q) >= limit:
                return False
            q.append(now)
            return True


def _resolve_verified_public_ip(host: str, port: int) -> str:
    """Resolve hostname once and guarantee EVERY returned IP is strictly public."""
    try:
        literal = ipaddress.ip_address(host.strip("[]"))
    except ValueError:
        literal = None
    if literal is not None:
        if not _is_public_ip(literal):
            raise URLRejected("Private, loopback, and reserved IP addresses are blocked.")
        return str(literal)

    lower = host.lower().rstrip(".")
    if lower == "localhost" or lower.endswith((".localhost", ".local", ".internal", ".lan", ".home.arpa")):
        raise URLRejected("Private and local hostnames are blocked.")
    try:
        addrs = resolve_host(host, port)
    except (socket.gaierror, UnicodeError, OSError):
        raise URLRejected(f"Could not resolve hostname '{host}'.") from None
    if not addrs:
        raise URLRejected("Hostname resolved to no addresses.")
    for addr in addrs:
        ip = ipaddress.ip_address(addr.split("%", 1)[0])
        if not _is_public_ip(ip):
            raise URLRejected("URL resolves to a private or reserved IP address.")
    return addrs[0]


def fetch_pinned_public_to_file(
    url: str,
    out_path: str,
    *,
    allowed_host_suffix: str | None = None,
    max_bytes: int = 50 * 1024 * 1024,
    max_redirects: int = 3,
    timeout: int = 30,
) -> int:
    """Download an HTTP(S) resource with DNS pinning (prevents DNS rebinding TOCTOU).

    Resolves DNS once, rejects any non-global IP, connects directly to the verified
    IP address (preserving TLS SNI and Host header), and re-validates every redirect.
    """
    current = url
    for _ in range(max_redirects + 1):
        parsed = urlparse(current)
        if parsed.scheme not in ("http", "https"):
            raise URLRejected("Only http:// and https:// URLs are supported.")
        host = (parsed.hostname or "").rstrip(".")
        if not host:
            raise URLRejected("URL is missing a hostname.")
        if allowed_host_suffix:
            suffix = allowed_host_suffix.lower().lstrip(".")
            lh = host.lower()
            if lh != suffix and not lh.endswith(f".{suffix}"):
                raise URLRejected(f"Host '{host}' is not permitted.")

        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        pinned_ip = _resolve_verified_public_ip(host, port)
        path = parsed.path or "/"
        if parsed.query:
            path = f"{path}?{parsed.query}"

        raw_sock = socket.create_connection((pinned_ip, port), timeout=timeout)
        conn: http.client.HTTPConnection | None = None
        try:
            if parsed.scheme == "https":
                ctx = ssl.create_default_context()
                tls_sock = ctx.wrap_socket(raw_sock, server_hostname=host)
                conn = http.client.HTTPSConnection(host, port=port, timeout=timeout, context=ctx)
                conn.sock = tls_sock
            else:
                conn = http.client.HTTPConnection(host, port=port, timeout=timeout)
                conn.sock = raw_sock

            conn.request("GET", path, headers={"Host": host, "User-Agent": "Mozilla/5.0"})
            resp = conn.getresponse()
            if resp.status in (301, 302, 303, 307, 308):
                loc = resp.getheader("Location")
                if not loc:
                    raise RuntimeError("Redirect missing Location header.")
                current = urljoin(current, loc)
                continue
            if resp.status != 200:
                raise RuntimeError(f"Upstream returned HTTP {resp.status}.")

            total = 0
            with open(out_path, "wb") as fh:
                while True:
                    chunk = resp.read(65536)
                    if not chunk:
                        break
                    total += len(chunk)
                    if total > max_bytes:
                        raise RuntimeError("File exceeds maximum allowed size.")
                    fh.write(chunk)
            return total
        finally:
            if conn is not None:
                try:
                    conn.close()
                except OSError:
                    pass
            else:
                try:
                    raw_sock.close()
                except OSError:
                    pass

    raise RuntimeError("Too many redirects.")
