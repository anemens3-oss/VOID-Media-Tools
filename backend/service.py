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
import threading
import time
from dataclasses import dataclass, field
from typing import Any

from .security import sanitize_filename

WORK_ROOT = os.environ.get("VOID_WORK_DIR", os.path.join(os.path.dirname(__file__), "tmp_jobs"))
MAX_CONCURRENT_JOBS = max(1, int(os.environ.get("VOID_MAX_JOBS", "2")))
JOB_TTL_SECONDS = max(60, int(os.environ.get("VOID_JOB_TTL", "900")))  # 15 min
MAX_FILESIZE_BYTES = int(os.environ.get("VOID_MAX_BYTES", str(500 * 1024 * 1024)))  # 500 MB
ANALYZE_TIMEOUT = 45
DOWNLOAD_TIMEOUT = 300

PROGRESS_RE = re.compile(
    r"\[download\]\s+(\d+(?:\.\d+)?)%\s+of\s+~?\s*([\d.]+)\s*([KMGTP]?i?B)?(?:\s+at\s+([\d.]+)\s*([KMGTP]?i?B/s))?(?:\s+ETA\s+([\d:]+))?"
)
FRAG_RE = re.compile(r"\(frag\s+(\d+)/(\d+)\)")


def detect_binary(name: str) -> str | None:
    return shutil.which(name)


def _js_runtime_args() -> list[str]:
    """Use Node.js when available (official yt-dlp JS runtime option)."""
    if detect_binary("node"):
        return ["--js-runtimes", "node"]
    return []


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


def analyze_url(url: str) -> dict[str, Any]:
    ytdlp_bin = detect_binary("yt-dlp")
    if not ytdlp_bin:
        raise RuntimeError("yt-dlp is not installed on the backend server.")

    cmd = [ytdlp_bin, "--no-playlist", "--no-warnings", *_js_runtime_args(), "-j", url]
    res = subprocess.run(cmd, capture_output=True, text=True, timeout=ANALYZE_TIMEOUT)
    if res.returncode != 0:
        err = (res.stderr or "").strip().splitlines()
        raise ValueError(err[-1] if err else "Failed to inspect URL metadata.")

    info = parse_ytdlp_json(res.stdout)
    return {
        "title": info.get("title") or "Untitled media",
        "thumbnail": info.get("thumbnail"),
        "duration": info.get("duration"),
        "uploader": info.get("uploader") or info.get("channel"),
        "extractor": info.get("extractor_key") or info.get("extractor") or "Unknown",
        "webpageUrl": info.get("webpage_url") or url,
        "formats": extract_formats(info),
    }


@dataclass
class Job:
    id: str
    url: str
    format_id: str | None
    audio_format: str | None
    title: str
    work_dir: str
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
        self._jobs: dict[str, Job] = {}
        self._lock = threading.Lock()
        self._sem = threading.Semaphore(MAX_CONCURRENT_JOBS)
        threading.Thread(target=self._janitor, name="void-job-janitor", daemon=True).start()

    def active_count(self) -> int:
        with self._lock:
            return sum(1 for j in self._jobs.values() if j.status in ("queued", "downloading", "merging"))

    def create(self, url: str, format_id: str | None = None, audio_format: str | None = None, title: str = "") -> Job:
        job_id = secrets.token_urlsafe(12)
        work_dir = os.path.join(WORK_ROOT, job_id)
        os.makedirs(work_dir, exist_ok=True)
        job = Job(
            id=job_id,
            url=url,
            format_id=format_id,
            audio_format=audio_format,
            title=title or "void-media",
            work_dir=work_dir,
        )
        with self._lock:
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
            out_tpl = os.path.join(job.work_dir, "output.%(ext)s")
            cmd = [
                ytdlp_bin,
                "--no-playlist",
                "--newline",
                "--max-filesize",
                str(MAX_FILESIZE_BYTES),
                *_js_runtime_args(),
                "-o",
                out_tpl,
            ]

            if job.audio_format:
                if job.format_id:
                    # Prefer selected format; fall back cleanly to bestaudio and convert via FFmpeg if needed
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
