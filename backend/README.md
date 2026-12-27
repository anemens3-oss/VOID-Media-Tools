# VOID Media Tools — Self-Hosted Downloader Backend

Optional FastAPI + `yt-dlp` + `ffmpeg` backend service designed to run separately from Cloudflare Pages.

## Local Run

```bash
python -m venv .venv
source .venv/bin/activate  # or .venv\Scripts\activate on Windows
pip install -r requirements.txt
uvicorn backend.main:app --host 0.0.0.0 --port 8000
```

## Docker

```bash
docker build -t void-backend ./backend
docker run -p 8000:8000 -e VOID_CORS_ORIGINS=https://your-site.pages.dev void-backend
```

## Environment Variables

- `VOID_CORS_ORIGINS` — comma-separated allowed frontend origins
- `VOID_WORK_DIR` — temp job folder (auto-cleaned after TTL)
- `VOID_MAX_JOBS` — max concurrent downloads (default `2`)
- `VOID_JOB_TTL` — retention seconds after completion (default `900`)
- `VOID_MAX_BYTES` — max download filesize in bytes (default `500 MB`)

## Connect Frontend

Set `VITE_BACKEND_URL=http://localhost:8000` (or your deployed backend URL) when building/running the frontend.

## Compliance

Use only with authorized/permitted media sources. No user cookies, passwords, or DRM circumvention are implemented.
