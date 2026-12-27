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

import mimetypes
import os
from typing import Literal

from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from pydantic import BaseModel, Field

from .security import RateLimiter, URLRejected, validate_public_url
from .service import JobManager, analyze_url, detect_binary
from .upscaler import is_ai_upscale_available
from .video_upscaler import is_ai_video_upscale_available

ALLOWED_ORIGINS = [
    o.strip()
    for o in os.environ.get(
        "VOID_CORS_ORIGINS",
        "http://localhost:5173,http://127.0.0.1:5173,https://void-media-tools.anemens3.workers.dev",
    ).split(",")
    if o.strip()
]

app = FastAPI(title="VOID Media Downloader Backend", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=ALLOWED_ORIGINS,
    allow_credentials=False,
    allow_methods=["GET", "POST", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type"],
)

limiter = RateLimiter(window_sec=60.0)
jobs = JobManager()


class AnalyzeRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=2048)


class DownloadRequest(BaseModel):
    url: str = Field(..., min_length=1, max_length=2048)
    formatId: str | None = None
    audioFormat: Literal["mp3", "m4a", "opus", "wav", "flac"] | None = None
    audioBitrate: Literal[128, 192, 256, 320] | None = None
    title: str = ""


def _client_ip(request: Request) -> str:
    return request.client.host if request.client else "unknown"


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
    if not limiter.allow("analyze", ip, limit=20):
        raise HTTPException(status_code=429, detail="Too many analysis requests. Please wait a minute.")

    try:
        safe_url = validate_public_url(body.url)
        return analyze_url(safe_url)
    except URLRejected as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc)) from None
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from None


@app.post("/api/download")
def start_download(body: DownloadRequest, request: Request):
    ip = _client_ip(request)
    if not limiter.allow("download", ip, limit=10):
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Try again shortly.")

    try:
        safe_url = validate_public_url(body.url)
    except URLRejected as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from None

    job = jobs.create(
        url=safe_url,
        format_id=body.formatId,
        audio_format=body.audioFormat,
        audio_bitrate=body.audioBitrate,
        title=body.title,
    )
    return job.public()


@app.get("/api/jobs/{job_id}")
def get_job(job_id: str):
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or expired.")
    return job.public()


@app.get("/api/jobs/{job_id}/file")
def get_job_file(job_id: str):
    job = jobs.get(job_id)
    if not job:
        raise HTTPException(status_code=404, detail="Job not found or expired.")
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
def delete_job(job_id: str):
    ok = jobs.cancel_and_cleanup(job_id)
    if not ok:
        raise HTTPException(status_code=404, detail="Job not found.")
    return {"cancelled": True, "id": job_id}
