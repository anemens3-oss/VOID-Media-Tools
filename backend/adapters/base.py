"""Unified interface for VOID Media Tools platform adapters."""

from __future__ import annotations

from dataclasses import dataclass
from urllib.parse import urlparse


@dataclass(frozen=True)
class PlatformAdapter:
    id: str
    name: str
    hosts: tuple[str, ...]
    supports_video: bool = True
    supports_audio: bool = True
    supports_image: bool = False
    max_quality_hint: str = "Best available (up to 4K/8K when provided)"
    notes: str = "Publicly accessible media only via yt-dlp."

    def matches_url(self, url: str) -> bool:
        try:
            host = (urlparse(url).hostname or "").lower().rstrip(".")
        except Exception:
            return False
        if not host:
            return False
        return any(host == h or host.endswith(f".{h}") for h in self.hosts)
