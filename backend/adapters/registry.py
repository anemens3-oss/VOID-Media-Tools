"""Registry of modular platform adapters for VOID Media Tools.

Each adapter describes domain matching and capabilities for publicly accessible
media processed through the existing yt-dlp + FFmpeg backend pipeline.
No DRM, login-wall, or access-control circumvention is implemented.
"""

from __future__ import annotations

from .base import PlatformAdapter

ADAPTERS: tuple[PlatformAdapter, ...] = (
    PlatformAdapter(
        id="youtube_music",
        name="YouTube Music",
        hosts=("music.youtube.com",),
        supports_video=False,
        supports_audio=True,
        max_quality_hint="MP3 128–320 kbps",
    ),
    PlatformAdapter(
        id="youtube",
        name="YouTube",
        hosts=("youtube.com", "youtu.be", "youtube-nocookie.com"),
        supports_video=True,
        supports_audio=True,
        max_quality_hint="Up to 2160p (4K) / 4320p (8K)",
    ),
    PlatformAdapter(
        id="pinterest",
        name="Pinterest",
        hosts=("pinterest.com", "pinterest.ru", "pin.it"),
        supports_video=True,
        supports_audio=False,
        supports_image=True,
        max_quality_hint="Original + AI upscale up to 4K",
    ),
    PlatformAdapter(
        id="tiktok",
        name="TikTok",
        hosts=("tiktok.com", "vm.tiktok.com", "vt.tiktok.com"),
        supports_video=True,
        supports_audio=True,
    ),
    PlatformAdapter(
        id="instagram",
        name="Instagram",
        hosts=("instagram.com",),
        supports_video=True,
        supports_audio=False,
        supports_image=True,
    ),
    PlatformAdapter(
        id="facebook",
        name="Facebook",
        hosts=("facebook.com", "fb.watch"),
        supports_video=True,
        supports_audio=False,
    ),
    PlatformAdapter(
        id="twitter",
        name="X (Twitter)",
        hosts=("twitter.com", "x.com", "fxtwitter.com"),
        supports_video=True,
        supports_audio=False,
    ),
    PlatformAdapter(
        id="reddit",
        name="Reddit",
        hosts=("reddit.com", "redd.it", "v.redd.it"),
        supports_video=True,
        supports_audio=False,
    ),
    PlatformAdapter(
        id="vimeo",
        name="Vimeo",
        hosts=("vimeo.com", "player.vimeo.com"),
        supports_video=True,
        supports_audio=True,
    ),
    PlatformAdapter(
        id="twitch",
        name="Twitch",
        hosts=("twitch.tv", "clips.twitch.tv"),
        supports_video=True,
        supports_audio=True,
    ),
    PlatformAdapter(
        id="dailymotion",
        name="Dailymotion",
        hosts=("dailymotion.com", "dai.ly"),
        supports_video=True,
        supports_audio=True,
    ),
    PlatformAdapter(
        id="vk",
        name="VK Video",
        hosts=("vk.com", "vkvideo.ru"),
        supports_video=True,
        supports_audio=False,
    ),
    PlatformAdapter(
        id="rumble",
        name="Rumble",
        hosts=("rumble.com",),
        supports_video=True,
        supports_audio=False,
    ),
)


def detect_platform(url: str) -> PlatformAdapter | None:
    """Return the first matching PlatformAdapter for the given URL, or None."""
    for adapter in ADAPTERS:
        if adapter.matches_url(url):
            return adapter
    return None


def list_platforms() -> list[dict[str, object]]:
    return [
        {
            "id": a.id,
            "name": a.name,
            "hosts": list(a.hosts),
            "supportsVideo": a.supports_video,
            "supportsAudio": a.supports_audio,
            "supportsImage": a.supports_image,
            "maxQualityHint": a.max_quality_hint,
        }
        for a in ADAPTERS
    ]
