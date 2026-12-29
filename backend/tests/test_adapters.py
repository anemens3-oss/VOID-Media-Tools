"""Unit tests for the modular platform adapter registry."""

from __future__ import annotations

import unittest

from backend.adapters import ADAPTERS, detect_platform, list_platforms


class TestPlatformAdapters(unittest.TestCase):
    def test_minimum_ten_platforms_registered(self) -> None:
        self.assertGreaterEqual(len(ADAPTERS), 10)
        self.assertEqual(len(list_platforms()), len(ADAPTERS))

    def test_detects_supported_urls(self) -> None:
        cases = [
            ("https://music.youtube.com/watch?v=abc", "youtube_music"),
            ("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "youtube"),
            ("https://youtu.be/dQw4w9WgXcQ", "youtube"),
            ("https://ru.pinterest.com/pin/123456/", "pinterest"),
            ("https://www.tiktok.com/@user/video/123", "tiktok"),
            ("https://www.instagram.com/reel/abc/", "instagram"),
            ("https://www.facebook.com/watch/?v=123", "facebook"),
            ("https://x.com/user/status/123", "twitter"),
            ("https://www.reddit.com/r/videos/comments/abc/", "reddit"),
            ("https://vimeo.com/12345678", "vimeo"),
            ("https://clips.twitch.tv/ExampleClip", "twitch"),
            ("https://www.dailymotion.com/video/x123", "dailymotion"),
            ("https://vkvideo.ru/video-1_2", "vk"),
            ("https://rumble.com/v123-example.html", "rumble"),
        ]
        for url, expected_id in cases:
            with self.subTest(url=url):
                adapter = detect_platform(url)
                self.assertIsNotNone(adapter)
                assert adapter is not None
                self.assertEqual(adapter.id, expected_id)

    def test_unknown_url_returns_none(self) -> None:
        self.assertIsNone(detect_platform("https://example.com/video.mp4"))
        self.assertIsNone(detect_platform("not-a-url"))


if __name__ == "__main__":
    unittest.main()
