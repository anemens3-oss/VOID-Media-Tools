"""SSRF-hardened URL validation (with DNS resolution) and sliding-window rate limiting.

Patterns adapted from YTDL-UI (MIT License, Copyright (c) 2026 JustAyden and dash1101).
"""

from __future__ import annotations

import ipaddress
import socket
import threading
import time
from collections import defaultdict, deque
from urllib.parse import urlparse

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
