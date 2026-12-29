"""Unit tests for yt-dlp binary detection and operator cookies handling."""

from __future__ import annotations

import os
import stat
import sys
import tempfile
import unittest
from pathlib import Path
from unittest import mock

from backend import service


class TestDetectBinary(unittest.TestCase):
    def test_prefers_active_venv_bin(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            fake_exe = os.path.join(tmp, "python")
            fake_ytdlp = os.path.join(tmp, "yt-dlp")
            Path(fake_ytdlp).write_text("#!/bin/sh\n", encoding="utf-8")
            os.chmod(fake_ytdlp, os.stat(fake_ytdlp).st_mode | stat.S_IXUSR)
            with mock.patch.object(sys, "executable", fake_exe), mock.patch.object(
                service.shutil, "which", return_value="/usr/bin/yt-dlp"
            ):
                self.assertEqual(service.detect_binary("yt-dlp"), fake_ytdlp)

    def test_falls_back_to_path(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            fake_exe = os.path.join(tmp, "python")
            with mock.patch.object(sys, "executable", fake_exe), mock.patch.object(
                service.shutil, "which", return_value="/usr/local/bin/ffmpeg"
            ):
                self.assertEqual(service.detect_binary("ffmpeg"), "/usr/local/bin/ffmpeg")


class TestCookiesArgs(unittest.TestCase):
    def test_empty_env_returns_no_args(self) -> None:
        with mock.patch.dict(os.environ, {"VOID_YTDLP_COOKIES_FILE": ""}, clear=False):
            self.assertEqual(service._cookies_args(), [])

    def test_missing_file_returns_no_args(self) -> None:
        with mock.patch.dict(
            os.environ, {"VOID_YTDLP_COOKIES_FILE": "/nonexistent/void-cookies.txt"}, clear=False
        ):
            self.assertEqual(service._cookies_args(), [])

    def test_readable_file_returns_cookies_flag(self) -> None:
        with tempfile.NamedTemporaryFile(mode="w", suffix=".txt", delete=False) as tf:
            tf.write("# Netscape HTTP Cookie File\n")
            path = tf.name
        try:
            with mock.patch.dict(os.environ, {"VOID_YTDLP_COOKIES_FILE": path}, clear=False):
                self.assertEqual(service._cookies_args(), ["--cookies", path])
        finally:
            os.unlink(path)

    def test_all_three_ytdlp_invocations_include_cookies_args(self) -> None:
        src = Path(service.__file__).read_text(encoding="utf-8")
        # analyze_url, Pinterest AI video dl_cmd, and standard JobManager download cmd
        self.assertGreaterEqual(src.count("*_cookies_args()"), 3)


if __name__ == "__main__":
    unittest.main()
