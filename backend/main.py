"""VOID Media Tools — Self-hosted FastAPI Downloader Backend.

Endpoints:
  GET    /api/health
  POST   /api/analyze
  POST   /api/download
  GET    /api/jobs/{job_id}
  GET    /api/jobs/{job_id}/file
  DELETE /api/jobs/{job_id}
"""

from __future__ import annotations

import json
import logging
import mimetypes
import os
import re
import urllib.parse
import urllib.request
from contextlib import asynccontextmanager
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse, JSONResponse
from pydantic import BaseModel, Field

from .security import RateLimiter, URLRejected, validate_public_url
from .service import JobManager, analyze_url, detect_binary
from .upscaler import is_ai_upscale_available
from .video_upscaler import is_ai_video_upscale_available

logger = logging.getLogger("void.backend")

ANALYZE_RATE_LIMIT = max(1, int(os.environ.get("VOID_ANALYZE_LIMIT", "20")))
DOWNLOAD_RATE_LIMIT = max(1, int(os.environ.get("VOID_DOWNLOAD_LIMIT", "10")))
JOBS_POLL_LIMIT = max(10, int(os.environ.get("VOID_JOBS_LIMIT", "120")))
JOBS_ACTION_LIMIT = max(5, int(os.environ.get("VOID_JOBS_ACTION_LIMIT", "30")))
MAX_REQUEST_BODY_BYTES = max(1024, int(os.environ.get("VOID_MAX_BODY_BYTES", "16384")))  # 16 KB
VOID_ENV = os.environ.get("VOID_ENV", "").strip().lower()
TURNSTILE_SECRET = os.environ.get("VOID_TURNSTILE_SECRET", "").strip()
JOB_ID_RE = re.compile(r"^[A-Za-z0-9_-]{12,64}$")

ALLOWED_ORIGINS = [
    o.strip()
    for o in os.environ.get(
        "VOID_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,https://void-media-tools.ru,https://www.void-media-tools.ru,https://void-media-tools.anemens3.workers.dev",
    ).split(",")
    if o.strip()
]

limiter = RateLimiter(window_sec=60.0)
jobs = JobManager()


@asynccontextmanager
async def lifespan(_app: FastAPI):
    yield
    jobs.shutdown()


app = FastAPI(title="VOID Media Downloader Backend", version="1.0.0", lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)


@app.middleware("http")
async def security_middleware(request: Request, call_next):
    # Enforce strict request body size limit (413 Payload Too Large)
    cl = request.headers.get("content-length")
    if cl and cl.isdigit() and int(cl) > MAX_REQUEST_BODY_BYTES:
        return JSONResponse(status_code=413, content={"detail": "Request body too large."})
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("X-Frame-Options", "DENY")
    response.headers.setdefault("Referrer-Policy", "no-referrer")
    response.headers.setdefault("Cache-Control", "no-store")
    response.headers.setdefault("X-Robots-Tag", "noindex, nofollow")
    return response


@app.exception_handler(Exception)
async def safe_exception_handler(_request: Request, exc: Exception):
    logger.error("Unhandled backend error: %s", type(exc).__name__)
    return JSONResponse(status_code=500, content={"detail": "Internal server error."})


def _verify_turnstile(token: str | None, remote_ip: str) -> bool:
    """Verify Cloudflare Turnstile token server-side.
    Fails closed when VOID_ENV=production and VOID_TURNSTILE_SECRET is missing.
    """
    if not TURNSTILE_SECRET:
        if VOID_ENV == "production":
            logger.error("Turnstile secret is missing in production; rejecting request (fail-closed).")
            return False
        return True
    if not token or len(token) > 2048:
        return False
    payload = urllib.parse.urlencode({
        "secret": TURNSTILE_SECRET,
        "response": token,
        "remoteip": remote_ip if remote_ip != "unknown" else "",
    }).encode("utf-8")
    req = urllib.request.Request(
        "https://challenges.cloudflare.com/turnstile/v0/siteverify",
        data=payload,
        headers={"Content-Type": "application/x-www-form-urlencoded"},
        method="POST",
    )
    try:
        with urllib.request.urlopen(req, timeout=10) as resp:
            data = json.loads(resp.read().decode("utf-8"))
        return bool(data.get("success"))
    except Exception as exc:
        logger.warning("Turnstile verification failed: %s", type(exc).__name__)
        return False


def _validate_job_owner(job_id: str, request: Request):
    if not JOB_ID_RE.match(job_id):
        raise HTTPException(status_code=404, detail="Job not found or expired.")
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or expired.")
    ip = _client_ip(request)
    if job.client_ip != "unknown" and ip != job.client_ip:
        raise HTTPException(status_code=403, detail="Access denied for this job.")
    return job


class AnalyzeRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=2048)
    turnstileToken: str | None = Field(default=None, max_length=2048)


class DownloadRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=2048)
    formatId: str | None = Field(default=None, max_length=1024)
    audioFormat: Literal["mp3", "m4a", "opus", "wav", "flac"] | None = None
    audioBitrate: Literal[128, 192, 256, 320] | None = None
    title: str = Field(default="", max_length=300)
    turnstileToken: str | None = Field(default=None, max_length=2048)


def _client_ip(request: Request) -> str:
    peer = request.client.host if request.client else "unknown"
    # Trust CF-Connecting-IP only when traffic arrives via local cloudflared tunnel
    if peer in ("127.0.0.1", "::1"):
        cf_ip = (request.headers.get("cf-connecting-ip") or "").strip()
        if cf_ip:
            return cf_ip[:64]
    return peer


@app.get("/api/health")
def health():
    return {
        "status": "ok",
        "ytdlp": detect_binary("yt-dlp") is not None,
        "ffmpeg": detect_binary("ffmpeg") is not None,
        "ffprobe": detect_binary("ffprobe") is not None,
        "aiUpscale": is_ai_upscale_available(),
        "aiVideoUpscale": is_ai_video_upscale_available(),
        "activeJobs": jobs.active_count(),
    }


@app.post("/api/analyze")
def analyze(body: AnalyzeRequest, request: Request):
    ip = _client_ip(request)
    if not limiter.allow("analyze", ip, limit=ANALYZE_RATE_LIMIT):
        raise HTTPException(status_code=429, detail="Слишком много запросов на анализ. Подождите минуту.")

    if not _verify_turnstile(body.turnstileToken, ip):
        raise HTTPException(status_code=403, detail="Проверка безопасности (Turnstile) не пройдена.")

    try:
        safe_url = validate_public_url(body.url)
        return analyze_url(safe_url)
    except URLRejected as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None
    except RuntimeError as exc:
        logger.warning("analyze runtime error: %s", exc)
        raise HTTPException(status_code=503, detail=str(exc)) from None


@app.post("/api/download")
def start_download(body: DownloadRequest, request: Request):
    ip = _client_ip(request)
    if not limiter.allow("download", ip, limit=DOWNLOAD_RATE_LIMIT):
        raise HTTPException(status_code=429, detail="Превышен лимит запросов на скачивание. Подождите минуту.")

    if not _verify_turnstile(body.turnstileToken, ip):
        raise HTTPException(status_code=403, detail="Проверка безопасности (Turnstile) не пройдена.")

    try:
        safe_url = validate_public_url(body.url)
    except URLRejected as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None

    try:
        job = jobs.create(
            url=safe_url,
            format_id=body.formatId,
            audio_format=body.audioFormat,
            audio_bitrate=body.audioBitrate,
            title=body.title,
            client_ip=ip,
        )
    except RuntimeError as exc:
        raise HTTPException(status_code=429, detail=str(exc)) from None
    return job.public()


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str, request: Request):
    ip = _client_ip(request)
    if not limiter.allow("jobs_poll", ip, limit=JOBS_POLL_LIMIT):
        raise HTTPException(status_code=429, detail="Слишком частые запросы статуса задачи.")
    job = _validate_job_owner(job_id, request)
    return job.public()


@app.get("/api/jobs/{job_id}/file")
def get_job_file(job_id: str, request: Request):
    ip = _client_ip(request)
    if not limiter.allow("jobs_file", ip, limit=JOBS_ACTION_LIMIT):
        raise HTTPException(status_code=429, detail="Превышен лимит скачиваний.")
    job = _validate_job_owner(job_id, request)
    if job.status != "completed" or not job.file_path or not os.path.exists(job.file_path):
        raise HTTPException(status_code=409, detail="File is not ready yet.")
    # Guard against path traversal outside job work directory
    resolved_file = os.path.realpath(job.file_path)
    resolved_root = os.path.realpath(job.work_dir)
    if os.path.commonpath([resolved_file, resolved_root]) != resolved_root:
        raise HTTPException(status_code=403, detail="Invalid file path.")
    filename = job.file_name or os.path.basename(job.file_path)
    guessed_mime, _ = mimetypes.guess_type(filename)
    return FileResponse(
        path=job.file_path,
        filename=filename,
        media_type=guessed_mime or "application/octet-stream",
    )


@app.delete("/api/jobs/{job_id}")
def delete_job(job_id: str, request: Request):
    ip = _client_ip(request)
    if not limiter.allow("jobs_cancel", ip, limit=JOBS_ACTION_LIMIT):
        raise HTTPException(status_code=429, detail="Слишком много запросов отмены.")
    _validate_job_owner(job_id, request)
    ok = jobs.cancel_and_cleanup(job_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Job not found.")
    return {"cancelled": True, "id": job_id}
