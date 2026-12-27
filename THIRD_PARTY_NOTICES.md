# Third-Party Notices

VOID Media Tools incorporates design patterns, adapted MIT-licensed code, and open-source libraries listed below.

## Reference Repositories Analyzed (NOT all copied)

1. **YTDL-UI** — <https://github.com/JustAyden/YTDL-UI>
   - **License:** MIT License (Copyright (c) 2026 JustAyden and dash1101)
   - **Usage in VOID:** Adapted concepts and patterns for DNS-resolving SSRF URL validation, sliding-window rate limiting, and bounded background download job management (`backend/security.py`, `backend/service.py`).

2. **ReClip** — <https://github.com/averygan/reclip>
   - **License:** MIT License (Copyright (c) 2026)
   - **Usage in VOID:** Adapted pattern for resilient line-by-line `yt-dlp` JSON parsing and grouping available video formats by genuine source resolution (`backend/service.py`).

3. **MeTube** — <https://github.com/alexta69/metube>
   - **License:** GNU Affero General Public License v3.0 (AGPL-3.0)
   - **Usage in VOID:** **No source code copied.** Reviewed purely for architectural comparison (decoupled web UI + background downloader service). To maintain license separation, VOID does not vendor or copy AGPL-3.0 code.

## Bundled Runtime Dependencies

### Frontend (Browser-Local)
- **React / React DOM / React Router** — MIT License
- **Tailwind CSS** — MIT License
- **lucide-react** — ISC License
- **@ffmpeg/ffmpeg / @ffmpeg/util** — MIT License (FFmpeg.wasm core loaded lazily on demand from jsDelivr; FFmpeg itself is LGPL/GPL)
- **gifenc** — MIT License
- **lamejs** — LGPL-3.0
- **jszip** — MIT OR GPL-3.0 (used under MIT for local batch ZIP archive export)

### Optional Self-Hosted Backend (`backend/`)
- **FastAPI** — MIT License
- **Uvicorn** — BSD-3-Clause License
- **Pydantic** — MIT License
- **yt-dlp** — The Unlicense
- **FFmpeg** — LGPL-2.1+ / GPL-2.0+ (system binary used for merging/remuxing permitted streams)
