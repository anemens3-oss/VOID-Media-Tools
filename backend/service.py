"""Modular yt-dlp + FFmpeg background job engine for VOID Media Tools.

Patterns adapted from:
- YTDL-UI (MIT License, Copyright (c) 2026 JustAyden and dash1101) — job lifecycle & cleanup
- ReClip (MIT License, Copyright (c) 2026) — safe JSON parsing & resolution grouping

No AGPL-3.0 code is included. Intended strictly for authorized / permitted media workflows.
No user cookies, passwords, or DRM circumvention are implemented.
"""

from __future__ import annotations

import glob
import json
import os
import re
import secrets
import shutil
import subprocess
import sys
import threading
import time
import urllib.request
from dataclasses import dataclass, field
from typing import Any
from urllib.parse import urlparse

from .security import fetch_pinned_public_to_file, sanitize_filename, validate_public_url
from .upscaler import (
    build_image_resolution_options,
    downscale_image_file,
    get_image_dimensions_from_bytes,
    upscale_image_ai,
)
from .video_upscaler import (
    build_pinterest_video_options,
    upscale_video_ai,
)

WORK_ROOT = os.environ.get("VOID_WORK_DIR", os.path.join(os.path.dirname(__file__), "tmp_jobs"))
MAX_CONCURRENT_JOBS = max(1, int(os.environ.get("VOID_MAX_JOBS", "2")))
MAX_ACTIVE_JOBS_PER_IP = max(1, int(os.environ.get("VOID_MAX_JOBS_PER_IP", "2")))
MAX_IMAGE_DIM = 4096
JOB_TTL_SECONDS = max(60, int(os.environ.get("VOID_JOB_TTL", "900")))  # 15 min
MAX_FILESIZE_BYTES = int(os.environ.get("VOID_MAX_BYTES", str(500 * 1024 * 1024)))  # 500 MB
ANALYZE_TIMEOUT = 45
DOWNLOAD_TIMEOUT = 300

PROGRESS_RE = re.compile(
    r"\[download\]\s+(\d+(?:\.\d+)?)%\s+of\s+~?\s*([\d.]+)\s*([KMGTP]?i?B)?(?:\s+at\s+([\d.]+)\s*([KMGTP]?i?B/s))?(?:\s+ETA\s+([\d:]+))?"
)
FRAG_RE = re.compile(r"\(frag\s+(\d+)/(\d+)\)")


def detect_binary(name: str) -> str | None:
    """Locate a binary in the active Python venv first, then on system PATH."""
    venv_bin_dir = os.path.dirname(sys.executable)
    for candidate_name in (name, f"{name}.exe"):
        candidate = os.path.join(venv_bin_dir, candidate_name)
        if os.path.isfile(candidate) and os.access(candidate, os.X_OK):
            return candidate
    return shutil.which(name)


def _js_runtime_args() -> list[str]:
    """Use Node.js when available (official yt-dlp JS runtime option)."""
    if detect_binary("node"):
        return ["--js-runtimes", "node"]
    return []


def _cookies_args() -> list[str]:
    """Optional operator-managed cookies file (set via VOID_YTDLP_COOKIES_FILE outside Git)."""
    cookies_path = os.environ.get("VOID_YTDLP_COOKIES_FILE", "").strip()
    if not cookies_path:
        return []
    if not os.path.isfile(cookies_path) or not os.access(cookies_path, os.R_OK):
        return []
    return ["--cookies", cookies_path]


def _classify_ytdlp_error(err_text: str, *, is_pin: bool = False) -> str:
    lower = err_text.lower()
    if "sign in to confirm you" in lower or "not a bot" in lower:
        return (
            "YouTube временно запрашивает дополнительную проверку (анти-бот защита / ограничение по IP). "
            "Попробуйте позже или используйте другой источник (например, Pinterest или прямой файл). "
            "Сайт никогда не запрашивает ваши пароли или cookies."
        )
    if is_pin:
        return "Pinterest временно не предоставил доступ к медиа или этот тип публикации не поддерживается."
    err_lines = err_text.splitlines()
    return err_lines[-1] if err_lines else "Не удалось получить информацию о ссылке."


def parse_ytdlp_json(stdout: str) -> dict[str, Any]:
    """Return the first valid JSON object printed by yt-dlp."""
    for line in stdout.splitlines():
        line = line.strip()
        if line:
            return json.loads(line)
    raise ValueError("yt-dlp returned empty metadata output.")


def _video_format_score(f: dict[str, Any]) -> tuple[int, int, int, float]:
    """Prefer direct HTTPS DASH streams with real filesizes and H.264 over untested m3u8 manifests."""
    proto = (f.get("protocol") or "").lower()
    is_https = 1 if proto == "https" else 0
    vcodec = (f.get("vcodec") or "").lower()
    is_h264 = 1 if vcodec.startswith("avc") else 0
    has_size = 1 if (f.get("filesize") or f.get("filesize_approx")) else 0
    tbr = float(f.get("tbr") or 0)
    return (is_https, is_h264, has_size, tbr)


def extract_formats(info: dict[str, Any]) -> list[dict[str, Any]]:
    """Build genuine format options from yt-dlp metadata — never hardcode resolutions."""
    raw_formats = info.get("formats") or []
    best_video_by_height: dict[int, dict[str, Any]] = {}
    audio_options: list[dict[str, Any]] = []

    for f in raw_formats:
        vcodec = f.get("vcodec") or "none"
        acodec = f.get("acodec") or "none"
        height = f.get("height")
        proto = (f.get("protocol") or "").lower()
        size = f.get("filesize") or f.get("filesize_approx")

        if vcodec != "none" and height:
            # Skip storyboard/image manifests
            if proto == "mhtml":
                continue
            existing = best_video_by_height.get(height)
            if not existing or _video_format_score(f) > _video_format_score(existing):
                best_video_by_height[height] = f
        elif vcodec == "none" and acodec != "none" and proto == "https":
            audio_options.append({
                "id": f.get("format_id"),
                "kind": "audio",
                "qualityLabel": f"{int(round(f.get('abr') or f.get('tbr') or 0))} kbps" if (f.get("abr") or f.get("tbr")) else "Original audio",
                "container": (f.get("ext") or "m4a").upper(),
                "mimeType": f"audio/{f.get('ext') or 'mp4'}",
                "audioCodec": acodec,
                "videoCodec": None,
                "fps": None,
                "resolution": None,
                "estimatedSizeBytes": int(size) if size else None,
                "hasAudio": True,
                "hasVideo": False,
                "requiresMuxing": False,
                "isOriginal": True,
            })

    result: list[dict[str, Any]] = []
    for height in sorted(best_video_by_height.keys(), reverse=True):
        f = best_video_by_height[height]
        acodec = f.get("acodec") or "none"
        vcodec = f.get("vcodec") or "unknown"
        has_audio = acodec != "none"
        size = f.get("filesize") or f.get("filesize_approx")
        fps = f.get("fps")
        ext = (f.get("ext") or "mp4").lower()
        tag = "4K" if height >= 2160 else "2K" if height >= 1440 else "Full HD" if height >= 1080 else "HD" if height >= 720 else ""

        result.append({
            "id": f.get("format_id"),
            "kind": "video",
            "qualityLabel": f"{height}p{f' {tag}' if tag else ''}",
            "container": "MP4" if not has_audio else ext.upper(),
            "mimeType": f"video/{'mp4' if not has_audio else ext}",
            "resolution": f"{f.get('width') or '?'}×{height}",
            "fps": round(fps) if fps else None,
            "videoCodec": vcodec,
            "audioCodec": acodec if has_audio else "merged bestaudio",
            "estimatedSizeBytes": int(size) if size else None,
            "hasAudio": True,
            "hasVideo": True,
            "requiresMuxing": not has_audio,
            "isOriginal": has_audio,
        })

    # Keep top 3 distinct audio options by bitrate
    audio_options.sort(key=lambda x: x.get("estimatedSizeBytes") or 0, reverse=True)
    result.extend(audio_options[:3])

    # Fallback for Generic / direct single-file extractors where yt-dlp omits vcodec/height
    if not result and info.get("url"):
        ext = (info.get("ext") or "mp4").lower()
        size = info.get("filesize") or info.get("filesize_approx")
        height = info.get("height")
        width = info.get("width")
        is_audio = ext in ("mp3", "m4a", "wav", "ogg", "opus", "flac", "aac")
        result.append({
            "id": str(info.get("format_id") or "best"),
            "kind": "audio" if is_audio else "video",
            "qualityLabel": f"{height}p Original" if height else "Original",
            "container": ext.upper(),
            "mimeType": f"{'audio' if is_audio else 'video'}/{ext}",
            "resolution": f"{width}×{height}" if (width and height) else None,
            "fps": round(info["fps"]) if info.get("fps") else None,
            "videoCodec": info.get("vcodec") if info.get("vcodec") != "none" else None,
            "audioCodec": info.get("acodec") if info.get("acodec") != "none" else None,
            "estimatedSizeBytes": int(size) if size else None,
            "hasAudio": True,
            "hasVideo": not is_audio,
            "requiresMuxing": False,
            "isOriginal": True,
        })

    return result


def _is_youtube_music_url(url: str) -> bool:
    host = (urlparse(url).hostname or "").lower()
    return host == "music.youtube.com"


def _is_pinterest_url(url: str) -> bool:
    host = (urlparse(url).hostname or "").lower()
    return host == "pinterest.com" or host.endswith(".pinterest.com") or host == "pin.it"


def _fetch_pinterest_image_pin(url: str) -> dict[str, Any] | None:
    """Extract original public image URL from a Pinterest image pin (no auth/cookies)."""
    req = urllib.request.Request(
        url,
        headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/128.0.0.0 Safari/537.36",
            "Accept-Language": "en-US,en;q=0.9",
        },
    )
    with urllib.request.urlopen(req, timeout=20) as resp:
        html = resp.read().decode("utf-8", errors="ignore")

    # Prefer original high-resolution pinimg URL, excluding static UI sprites/icons
    og_img = re.search(r'<meta[^>]+property="og:image"[^>]+content="([^"]+)"', html)
    og_title = re.search(r'<meta[^>]+property="og:title"[^>]+content="([^"]+)"', html)

    img_url = None
    if og_img and "i.pinimg.com" in og_img.group(1):
        candidate = og_img.group(1)
        # Upgrade standard 736x/564x/236x og:image path to /originals/ only if HEAD confirms it exists
        if "/originals/" not in candidate:
            orig_candidate = re.sub(r"https://i\.pinimg\.com/[^/]+/", "https://i.pinimg.com/originals/", candidate)
            try:
                head = urllib.request.Request(orig_candidate, method="HEAD", headers={"User-Agent": "Mozilla/5.0"})
                with urllib.request.urlopen(head, timeout=10) as hresp:
                    if hresp.status == 200 and (hresp.headers.get("Content-Type") or "").startswith("image/"):
                        img_url = orig_candidate
            except Exception:
                img_url = candidate
        else:
            img_url = candidate

    if not img_url:
        matches = re.findall(r'https://i\.pinimg\.com/originals/[a-f0-9/]+\.(?:jpg|jpeg|png|webp)', html)
        if matches:
            img_url = matches[-1]

    if not img_url:
        return None

    size = None
    ext = (os.path.splitext(urlparse(img_url).path)[1] or ".jpg").lstrip(".").lower()
    if ext == "jpeg":
        ext = "jpg"
    mime = f"image/{'jpeg' if ext == 'jpg' else ext}"
    try:
        head = urllib.request.Request(img_url, method="HEAD", headers={"User-Agent": "Mozilla/5.0"})
        with urllib.request.urlopen(head, timeout=10) as hresp:
            cl = hresp.headers.get("Content-Length")
            if cl and cl.isdigit():
                size = int(cl)
            ct = (hresp.headers.get("Content-Type") or "").split(";")[0].strip().lower()
            if ct.startswith("image/"):
                mime = ct
    except Exception:
        pass

    orig_w: int | None = None
    orig_h: int | None = None
    try:
        # Download up to 15 MB to inspect real pixel dimensions accurately
        if size is None or size <= 15 * 1024 * 1024:
            img_req = urllib.request.Request(img_url, headers={"User-Agent": "Mozilla/5.0"})
            with urllib.request.urlopen(img_req, timeout=15) as iresp:
                img_bytes = iresp.read(15 * 1024 * 1024)
                if img_bytes:
                    orig_w, orig_h = get_image_dimensions_from_bytes(img_bytes)
                    if size is None:
                        size = len(img_bytes)
    except Exception:
        pass

    title = og_title.group(1).strip() if og_title else "Pinterest изображение"
    return {
        "title": title,
        "thumbnail": img_url,
        "duration": None,
        "uploader": "Pinterest",
        "extractor": "Pinterest",
        "webpageUrl": url,
        "formats": build_image_resolution_options(
            img_url=img_url,
            ext=ext,
            mime=mime,
            orig_w=orig_w,
            orig_h=orig_h,
            orig_size=size,
        ),
    }


def _mp3_bitrate_options(duration: float | None) -> list[dict[str, Any]]:
    options: list[dict[str, Any]] = []
    for kbps in (320, 256, 192, 128):
        est = int((kbps * 1000 * duration) / 8) if duration and duration > 0 else None
        options.append({
            "id": f"mp3-{kbps}",
            "kind": "audio",
            "qualityLabel": f"MP3 · {kbps} кбит/с",
            "container": "MP3",
            "mimeType": "audio/mpeg",
            "resolution": None,
            "fps": None,
            "videoCodec": None,
            "audioCodec": f"mp3 ({kbps} kbps)",
            "estimatedSizeBytes": est,
            "hasAudio": True,
            "hasVideo": False,
            "requiresMuxing": False,
            "isOriginal": False,
        })
    return options


def analyze_url(url: str) -> dict[str, Any]:
    ytdlp_bin = detect_binary("yt-dlp")
    if not ytdlp_bin:
        raise RuntimeError("yt-dlp is not installed on the backend server.")

    is_ym = _is_youtube_music_url(url)
    is_pin = _is_pinterest_url(url)

    if is_ym and not detect_binary("ffmpeg"):
        raise RuntimeError("Для конвертации YouTube Music в MP3 требуется FFmpeg на сервере.")

    cmd = [ytdlp_bin, "--no-playlist", "--no-warnings", *_js_runtime_args(), *_cookies_args(), "-j", url]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=ANALYZE_TIMEOUT)
    if res.returncode != 0:
        err_text = (res.stderr or "").strip()
        # Pinterest image pins cause yt-dlp to emit "No video formats found!"
        if is_pin and "No video formats found" in err_text:
            pin_img = _fetch_pinterest_image_pin(url)
            if pin_img:
                return pin_img
            raise ValueError("Это изображение или неподдерживаемый тип пина Pinterest: не удалось получить оригинальный файл.")
        raise ValueError(_classify_ytdlp_error(err_text, is_pin=is_pin))

    info = parse_ytdlp_json(res.stdout)
    if is_ym:
        formats = _mp3_bitrate_options(info.get("duration"))
    elif is_pin:
        raw_fmts = extract_formats(info)
        best_vid = next((f for f in raw_fmts if f["kind"] == "video"), None)
        if best_vid and best_vid.get("resolution"):
            rw, rh = (int(x) for x in str(best_vid["resolution"]).split("×"))
            formats = build_pinterest_video_options(
                format_id=str(best_vid["id"]),
                orig_w=rw,
                orig_h=rh,
                fps=best_vid.get("fps"),
                duration=info.get("duration"),
                vcodec=best_vid.get("videoCodec"),
                acodec=best_vid.get("audioCodec"),
                orig_size=best_vid.get("estimatedSizeBytes"),
            )
        else:
            formats = raw_fmts
    else:
        formats = extract_formats(info)
    return {
        "title": info.get("title") or "Untitled media",
        "thumbnail": info.get("thumbnail"),
        "duration": info.get("duration"),
        "uploader": info.get("uploader") or info.get("channel") or info.get("artist"),
        "extractor": "YouTube Music" if is_ym else (info.get("extractor_key") or info.get("extractor") or "Unknown"),
        "webpageUrl": info.get("webpage_url") or url,
        "formats": formats,
    }


@dataclass
class Job:
    id: str
    url: str
    format_id: str | None
    audio_format: str | None
    audio_bitrate: int | None
    title: str
    work_dir: str
    client_ip: str = "unknown"
    status: str = "queued"  # queued | downloading | merging | completed | cancelled | error
    progress: float = 0.0
    speed: str | None = None
    eta: str | None = None
    stage: str = "Queued"
    file_path: str | None = None
    file_name: str | None = None
    file_size: int | None = None
    error: str | None = None
    created_at: float = field(default_factory=time.time)
    finished_at: float | None = None
    cancel_event: threading.Event = field(default_factory=threading.Event)
    proc: subprocess.Popen[str] | None = None

    def public(self) -> dict[str, Any]:
        return {
            "id": self.id,
            "status": self.status,
            "progress": round(self.progress, 1),
            "speed": self.speed,
            "eta": self.eta,
            "stage": self.stage,
            "fileName": self.file_name,
            "fileSize": self.file_size,
            "error": self.error,
            "createdAt": self.created_at,
            "finishedAt": self.finished_at,
        }


class JobManager:
    def __init__(self) -> None:
        os.makedirs(WORK_ROOT, exist_ok=True)
        # Clean up orphaned work directories left behind after a crash or restart
        for entry in os.listdir(WORK_ROOT):
            full = os.path.join(WORK_ROOT, entry)
            if os.path.isdir(full):
                shutil.rmtree(full, ignore_errors=True)
        self._jobs: dict[str, Job] = {}
        self._lock = threading.Lock()
        self._sem = threading.Semaphore(MAX_CONCURRENT_JOBS)
        threading.Thread(target=self._janitor, name="void-job-janitor", daemon=True).start()

    def active_count(self) -> int:
        with self._lock:
            return sum(1 for j in self._jobs.values() if j.status in ("queued", "downloading", "merging"))

    def shutdown(self) -> None:
        """Gracefully terminate all active subprocesses and clean temporary directories."""
        with self._lock:
            active = [j for j in self._jobs.values() if j.status in ("queued", "downloading", "merging")]
            for j in active:
                j.cancel_event.set()
                j.status = "cancelled"
                j.stage = "Cancelled"
                j.finished_at = time.time()
        for j in active:
            proc = j.proc
            if proc and proc.poll() is None:
                try:
                    proc.terminate()
                    proc.wait(timeout=3)
                except subprocess.TimeoutExpired:
                    try:
                        proc.kill()
                    except OSError:
                        pass
                except OSError:
                    pass
            shutil.rmtree(j.work_dir, ignore_errors=True)

    def create(
        self,
        url: str,
        format_id: str | None = None,
        audio_format: str | None = None,
        audio_bitrate: int | None = None,
        title: str = "",
        client_ip: str = "unknown",
    ) -> Job:
        with self._lock:
            # Deduplicate identical active job from the same client
            for existing in self._jobs.values():
                if (
                    existing.status in ("queued", "downloading", "merging")
                    and existing.client_ip == client_ip
                    and existing.url == url
                    and existing.format_id == format_id
                    and existing.audio_format == audio_format
                    and existing.audio_bitrate == audio_bitrate
                ):
                    return existing
            # Enforce per-IP active job cap
            ip_active = sum(
                1
                for existing in self._jobs.values()
                if existing.client_ip == client_ip
                and existing.status in ("queued", "downloading", "merging")
            )
            if ip_active >= MAX_ACTIVE_JOBS_PER_IP:
                raise RuntimeError(
                    f"Достигнут лимит активных задач ({MAX_ACTIVE_JOBS_PER_IP}). Дождитесь завершения или отмените текущую."
                )

            job_id = secrets.token_urlsafe(12)
            work_dir = os.path.join(WORK_ROOT, job_id)
            os.makedirs(work_dir, exist_ok=True)
            job = Job(
                id=job_id,
                url=url,
                format_id=format_id,
                audio_format=audio_format,
                audio_bitrate=audio_bitrate,
                title=title or "void-media",
                work_dir=work_dir,
                client_ip=client_ip,
            )
            self._jobs[job_id] = job
        threading.Thread(target=self._run, args=(job,), daemon=True).start()
        return job

    def get(self, job_id: str) -> Job | None:
        with self._lock:
            return self._jobs.get(job_id)

    def cancel_and_cleanup(self, job_id: str) -> bool:
        with self._lock:
            job = self._jobs.get(job_id)
            if not job:
                return False
            job.cancel_event.set()
            proc = job.proc
            job.status = "cancelled"
            job.stage = "Cancelled"
            job.finished_at = time.time()
        if proc and proc.poll() is None:
            try:
                proc.terminate()
                proc.wait(timeout=3)
            except subprocess.TimeoutExpired:
                try:
                    proc.kill()
                except OSError:
                    pass
            except OSError:
                pass
        shutil.rmtree(job.work_dir, ignore_errors=True)
        return True

    def _run(self, job: Job) -> None:
        ytdlp_bin = detect_binary("yt-dlp")
        if not ytdlp_bin:
            job.status = "error"
            job.error = "yt-dlp is not installed on the backend server."
            job.finished_at = time.time()
            return

        with self._sem:
            if job.cancel_event.is_set():
                return

            # Pinterest image download: original, clean downscale, or real AI Upscale (Real-ESRGAN)
            if job.format_id and (
                job.format_id.startswith("pin-image:")
                or job.format_id.startswith("pin-resize:")
                or job.format_id.startswith("pin-ai:")
            ):
                mode = "original"
                target_w = 0
                target_h = 0
                img_url = ""
                if job.format_id.startswith("pin-image:"):
                    mode = "original"
                    img_url = job.format_id[len("pin-image:"):]
                elif job.format_id.startswith("pin-resize:"):
                    mode = "resize"
                    rest = job.format_id[len("pin-resize:"):]
                    dims_part, img_url = rest.split(":", 1)
                    target_w, target_h = (int(x) for x in dims_part.lower().split("x"))
                else:
                    mode = "ai"
                    rest = job.format_id[len("pin-ai:"):]
                    dims_part, img_url = rest.split(":", 1)
                    target_w, target_h = (int(x) for x in dims_part.lower().split("x"))

                try:
                    # SSRF guard: always validate embedded Pinterest image URL and restrict host
                    img_url = validate_public_url(img_url)
                    img_host = (urlparse(img_url).hostname or "").lower()
                    if img_host != "pinimg.com" and not img_host.endswith(".pinimg.com"):
                        raise ValueError("Разрешены только изображения с серверов Pinterest (pinimg.com).")
                    if mode in ("resize", "ai") and not (
                        16 <= target_w <= MAX_IMAGE_DIM and 16 <= target_h <= MAX_IMAGE_DIM
                    ):
                        raise ValueError("Недопустимое целевое разрешение изображения.")

                    ext = os.path.splitext(urlparse(img_url).path)[1] or ".jpg"
                    orig_path = os.path.join(job.work_dir, f"source{ext}")
                    out_path = os.path.join(job.work_dir, f"output{ext}")

                    job.status = "downloading"
                    job.progress = 10.0
                    job.stage = "Скачивание оригинала"
                    downloaded = fetch_pinned_public_to_file(
                        img_url,
                        orig_path,
                        allowed_host_suffix="pinimg.com",
                        max_bytes=50 * 1024 * 1024,
                        timeout=30,
                    )
                    if downloaded == 0:
                        raise RuntimeError("Скачанный файл пуст.")

                    if mode == "original":
                        shutil.move(orig_path, out_path)
                        suffix = ""
                    elif mode == "resize":
                        job.status = "merging"
                        job.progress = 60.0
                        job.stage = "Сохранение готового файла"
                        fw, fh_px = downscale_image_file(orig_path, out_path, target_w, target_h, ext)
                        suffix = f"_{fw}x{fh_px}"
                    else:
                        job.status = "merging"
                        job.progress = 20.0

                        def _on_ai_progress(pct: float, stage: str) -> None:
                            job.progress = pct
                            job.stage = stage

                        def _set_ai_proc(p: subprocess.Popen[str] | None) -> None:
                            job.proc = p

                        fw, fh_px, _engine = upscale_image_ai(
                            orig_path,
                            out_path,
                            target_w,
                            target_h,
                            ext,
                            job.work_dir,
                            on_progress=_on_ai_progress,
                            cancel_event=job.cancel_event,
                            set_proc=_set_ai_proc,
                        )
                        suffix = f"_AI_{fw}x{fh_px}"

                    job.file_path = out_path
                    job.file_size = os.path.getsize(out_path)
                    job.file_name = f"{sanitize_filename(job.title)}{suffix}{ext}"
                    job.progress = 100.0
                    job.status = "completed"
                    job.stage = "Готово"
                    job.finished_at = time.time()
                except Exception as exc:
                    if not job.cancel_event.is_set():
                        job.status = "error"
                        job.error = str(exc) if mode == "ai" else f"Не удалось обработать изображение: {exc}"
                        job.finished_at = time.time()
                    shutil.rmtree(job.work_dir, ignore_errors=True)
                return

            # Pinterest AI Video Upscaling (download original -> batch Real-ESRGAN -> FFmpeg assemble + audio restore)
            if job.format_id and job.format_id.startswith("pin-vid-ai:"):
                rest = job.format_id[len("pin-vid-ai:"):]
                dims_part, raw_fmt_id = rest.split(":", 1)
                target_w, target_h = (int(x) for x in dims_part.lower().split("x"))
                src_path = os.path.join(job.work_dir, "source.mp4")
                out_path = os.path.join(job.work_dir, "output.mp4")
                try:
                    job.status = "downloading"
                    job.progress = 5.0
                    job.stage = "Скачивание оригинала"
                    dl_cmd = [
                        ytdlp_bin,
                        "--no-playlist",
                        "--newline",
                        "--max-filesize",
                        str(MAX_FILESIZE_BYTES),
                        *_js_runtime_args(),
                        *_cookies_args(),
                        "-f",
                        f"{raw_fmt_id}+bestaudio[ext=m4a]/{raw_fmt_id}+bestaudio/{raw_fmt_id}/best",
                        "--merge-output-format",
                        "mp4",
                        "-o",
                        src_path,
                        job.url,
                    ]
                    p_dl = subprocess.Popen(
                        dl_cmd, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, bufsize=1
                    )
                    job.proc = p_dl
                    assert p_dl.stdout is not None
                    last_dl_line = ""
                    for line in p_dl.stdout:
                        if job.cancel_event.is_set():
                            p_dl.terminate()
                            return
                        line = line.strip()
                        if not line:
                            continue
                        last_dl_line = line
                        m = PROGRESS_RE.search(line)
                        if m:
                            pct = float(m.group(1))
                            job.progress = 5.0 + (pct * 0.10)  # 5% -> 15%
                            job.stage = f"Скачивание оригинала · {int(round(pct))}%"
                    rc_dl = p_dl.wait(timeout=DOWNLOAD_TIMEOUT)
                    job.proc = None
                    if job.cancel_event.is_set():
                        return
                    if rc_dl != 0 or not os.path.isfile(src_path) or os.path.getsize(src_path) == 0:
                        raise RuntimeError(last_dl_line or "Не удалось скачать оригинальное видео Pinterest.")

                    job.status = "merging"
                    job.progress = 16.0

                    def _on_vid_progress(pct: float, stage: str) -> None:
                        job.progress = pct
                        job.stage = stage

                    def _set_vid_proc(p: subprocess.Popen[str] | None) -> None:
                        job.proc = p

                    meta = upscale_video_ai(
                        src_path,
                        out_path,
                        target_w,
                        target_h,
                        job.work_dir,
                        on_progress=_on_vid_progress,
                        cancel_event=job.cancel_event,
                        set_proc=_set_vid_proc,
                    )
                    fw, fh_px = meta["width"], meta["height"]
                    job.file_path = out_path
                    job.file_size = os.path.getsize(out_path)
                    job.file_name = f"{sanitize_filename(job.title)}_AI_{fw}x{fh_px}.mp4"
                    job.progress = 100.0
                    job.status = "completed"
                    job.stage = "Готово"
                    job.finished_at = time.time()
                except Exception as exc:
                    if not job.cancel_event.is_set():
                        job.status = "error"
                        job.error = str(exc)
                        job.finished_at = time.time()
                return

            out_tpl = os.path.join(job.work_dir, "output.%(ext)s")
            cmd = [
                ytdlp_bin,
                "--no-playlist",
                "--newline",
                "--max-filesize",
                str(MAX_FILESIZE_BYTES),
                *_js_runtime_args(),
                *_cookies_args(),
                "-o",
                out_tpl,
            ]

            is_mp3_job = (
                job.audio_format == "mp3"
                or _is_youtube_music_url(job.url)
                or (job.format_id is not None and job.format_id.startswith("mp3-"))
            )
            if is_mp3_job:
                if not detect_binary("ffmpeg"):
                    job.status = "error"
                    job.error = "FFmpeg не найден на сервере — конвертация в MP3 невозможна."
                    job.finished_at = time.time()
                    return
                bitrate = job.audio_bitrate
                if not bitrate and job.format_id and job.format_id.startswith("mp3-"):
                    try:
                        bitrate = int(job.format_id.split("-")[1])
                    except ValueError:
                        bitrate = 192
                bitrate = bitrate if bitrate in (128, 192, 256, 320) else 192
                cmd += [
                    "-f", "bestaudio/best",
                    "--extract-audio",
                    "--audio-format", "mp3",
                    "--audio-quality", f"{bitrate}K",
                    "--embed-metadata",
                ]
            elif job.audio_format:
                if job.format_id:
                    cmd += ["-f", f"{job.format_id}/bestaudio/best", "-x", "--audio-format", job.audio_format.lower()]
                else:
                    cmd += ["-x", "--audio-format", job.audio_format.lower()]
            elif job.format_id:
                cmd += ["-f", f"{job.format_id}+bestaudio[ext=m4a]/{job.format_id}+bestaudio/{job.format_id}/best", "--merge-output-format", "mp4"]
            else:
                cmd += ["-f", "bestvideo[protocol=https]+bestaudio[protocol=https]/bestvideo+bestaudio/best", "--merge-output-format", "mp4"]

            cmd.append(job.url)
            job.status = "downloading"
            job.stage = "Starting download"

            try:
                proc = subprocess.Popen(
                    cmd,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    text=True,
                    bufsize=1,
                )
                job.proc = proc
                assert proc.stdout is not None

                last_line = ""
                for line in proc.stdout:
                    if job.cancel_event.is_set():
                        proc.terminate()
                        return
                    line = line.strip()
                    if not line:
                        continue
                    last_line = line

                    m = PROGRESS_RE.search(line)
                    fm = FRAG_RE.search(line)
                    if m:
                        pct = float(m.group(1))
                        if fm and int(fm.group(2)) > 0:
                            pct = (int(fm.group(1)) / int(fm.group(2))) * 100.0
                        job.progress = min(99.9, pct)
                        if m.group(4) and m.group(5):
                            job.speed = f"{m.group(4)} {m.group(5)}"
                        if m.group(6):
                            job.eta = m.group(6)
                        job.stage = "Downloading"
                    elif fm and int(fm.group(2)) > 0:
                        job.progress = min(99.9, (int(fm.group(1)) / int(fm.group(2))) * 100.0)
                        job.stage = f"Downloading ({fm.group(1)}/{fm.group(2)})"
                    elif "[Merger]" in line or "Merging formats" in line:
                        job.status = "merging"
                        job.stage = "Merging video and audio"
                    elif "[ExtractAudio]" in line:
                        job.status = "merging"
                        job.stage = "Extracting audio"

                try:
                    rc = proc.wait(timeout=DOWNLOAD_TIMEOUT)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    job.status = "error"
                    job.error = "Download timed out."
                    job.finished_at = time.time()
                    shutil.rmtree(job.work_dir, ignore_errors=True)
                    return
                if job.cancel_event.is_set():
                    return
                if rc != 0:
                    job.status = "error"
                    job.error = last_line or "Download failed."
                    job.finished_at = time.time()
                    return

                candidates = [
                    p for p in glob.glob(os.path.join(job.work_dir, "output.*"))
                    if not p.endswith(".part")
                ]
                if not candidates:
                    job.status = "error"
                    job.error = "Download finished but no output file was found."
                    job.finished_at = time.time()
                    return

                chosen = candidates[0]
                ext = os.path.splitext(chosen)[1]
                job.file_path = chosen
                job.file_size = os.path.getsize(chosen)
                job.file_name = f"{sanitize_filename(job.title)}{ext}"
                job.progress = 100.0
                job.status = "completed"
                job.stage = "Completed"
                job.finished_at = time.time()
            except Exception as exc:
                if not job.cancel_event.is_set():
                    job.status = "error"
                    job.error = str(exc)
                    job.finished_at = time.time()

    def _janitor(self) -> None:
        while True:
            time.sleep(60)
            now = time.time()
            with self._lock:
                expired = [
                    jid for jid, j in self._jobs.items()
                    if j.finished_at is not None and (now - j.finished_at) > JOB_TTL_SECONDS
                ]
                for jid in expired:
                    job = self._jobs.pop(jid)
                    shutil.rmtree(job.work_dir, ignore_errors=True)
