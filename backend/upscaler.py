"""Modular AI Super Resolution module for VOID Media Tools.

Uses official `realesrgan-ncnn-vulkan` (BSD-3-Clause / MIT) for real neural
upscaling via Vulkan GPU acceleration (or CPU fallback when no GPU is present).
Never silently falls back to bicubic/FFmpeg stretching if the AI model is
missing or fails.
"""

from __future__ import annotations

import os
import re
import shutil
import subprocess
import threading
from io import BytesIO
from typing import Any, Callable

from PIL import Image

DEFAULT_SCRATCH_BIN = r"C:\Users\aneme\.gemini\antigravity\brain\5f92f5c2-46fd-48e5-a4c4-44f212577196\scratch\realesrgan\realesrgan-ncnn-vulkan.exe"
MAX_INPUT_PIXELS = int(os.environ.get("VOID_AI_MAX_INPUT_PIXELS", str(24 * 1024 * 1024)))  # 24 MP safety cap
MAX_TILE_SIZE = os.environ.get("VOID_AI_TILE_SIZE", "256")  # Safe for 4 GB VRAM GPUs (e.g. RX 580)
AI_TIMEOUT_SECONDS = max(60, int(os.environ.get("VOID_AI_TIMEOUT", "300")))

PROGRESS_PERCENT_RE = re.compile(r"(\d+(?:[.,]\d+)?)\s*%")

# Single mutex so concurrent requests never exhaust GPU VRAM
_UPSCALE_LOCK = threading.Lock()

# Resolution tier definitions (target height for landscape/square, target width for portrait)
RESOLUTION_TIERS: list[tuple[str, str, int]] = [
    ("480p", "480p", 480),
    ("720p", "720p HD", 720),
    ("1080p", "1080p Full HD", 1080),
    ("1440p", "1440p 2K", 1440),
    ("2160p", "2160p 4K", 2160),
]


def find_realesrgan_binary() -> str | None:
    """Return path to realesrgan-ncnn-vulkan executable if enabled and present."""
    if os.environ.get("VOID_DISABLE_AI_UPSCALE", "").strip().lower() in ("1", "true", "yes"):
        return None

    env_bin = os.environ.get("VOID_REALESRGAN_BIN", "").strip()
    if env_bin:
        return env_bin if os.path.isfile(env_bin) else None

    which_bin = shutil.which("realesrgan-ncnn-vulkan")
    if which_bin:
        return which_bin

    local_bin = os.path.join(os.path.dirname(__file__), "tools", "realesrgan", "realesrgan-ncnn-vulkan.exe")
    if os.path.isfile(local_bin):
        return local_bin

    if os.path.isfile(DEFAULT_SCRATCH_BIN):
        return DEFAULT_SCRATCH_BIN

    return None


def is_ai_upscale_available() -> bool:
    bin_path = find_realesrgan_binary()
    if not bin_path:
        return False
    models_dir = os.path.join(os.path.dirname(bin_path), "models")
    return os.path.isfile(os.path.join(models_dir, "realesrgan-x4plus.bin")) and os.path.isfile(
        os.path.join(models_dir, "realesrgan-x4plus.param")
    )


def get_image_dimensions_from_bytes(data: bytes) -> tuple[int, int]:
    """Read exact (width, height) from image bytes without loading full pixel buffer."""
    with Image.open(BytesIO(data)) as img:
        return img.size


def compute_aspect_target(orig_w: int, orig_h: int, tier_px: int) -> tuple[int, int]:
    """Compute aspect-ratio-preserving target dimensions without cropping."""
    if orig_w <= 0 or orig_h <= 0:
        return (tier_px, tier_px)
    if orig_w >= orig_h:
        target_h = tier_px
        target_w = max(2, int(round(orig_w * (target_h / orig_h))))
    else:
        target_w = tier_px
        target_h = max(2, int(round(orig_h * (target_w / orig_w))))
    # Keep even dimensions for clean encoding
    target_w = target_w if target_w % 2 == 0 else target_w + 1
    target_h = target_h if target_h % 2 == 0 else target_h + 1
    return (target_w, target_h)


def estimate_scaled_size(orig_size: int | None, orig_w: int, orig_h: int, target_w: int, target_h: int) -> int | None:
    if not orig_size or orig_w <= 0 or orig_h <= 0:
        return None
    area_ratio = (target_w * target_h) / (orig_w * orig_h)
    # Compressed JPEG/WebP size grows roughly sub-linearly with pixel count (exponent ~0.82)
    factor = area_ratio ** 0.82 if area_ratio >= 1.0 else area_ratio ** 0.88
    return max(1024, int(round(orig_size * factor)))


def build_image_resolution_options(
    *,
    img_url: str,
    ext: str,
    mime: str,
    orig_w: int | None,
    orig_h: int | None,
    orig_size: int | None,
) -> list[dict[str, Any]]:
    """Build genuine resolution options for an image pin.

    Status values:
    - "original": matches original source resolution (no processing)
    - "available": original or clean downscale (no AI required)
    - "ai-upscale": higher than original, requires real Real-ESRGAN AI Super Resolution
    """
    container = ext.upper()
    options: list[dict[str, Any]] = []
    res_str = f"{orig_w}×{orig_h}" if (orig_w and orig_h) else None

    options.append({
        "id": f"pin-image:{img_url}",
        "kind": "image",
        "qualityLabel": "Оригинал",
        "container": container,
        "mimeType": mime,
        "resolution": res_str,
        "fps": None,
        "videoCodec": None,
        "audioCodec": None,
        "estimatedSizeBytes": orig_size,
        "hasAudio": False,
        "hasVideo": False,
        "requiresMuxing": False,
        "isOriginal": True,
        "upscaleMode": "original",
        "targetWidth": orig_w,
        "targetHeight": orig_h,
    })

    if not orig_w or not orig_h:
        return options

    short_side = min(orig_w, orig_h)
    ai_ready = is_ai_upscale_available()

    for tier_key, tier_label, tier_px in RESOLUTION_TIERS:
        tw, th = compute_aspect_target(orig_w, orig_h, tier_px)
        is_exact_original = abs(tw - orig_w) <= 2 and abs(th - orig_h) <= 2
        if is_exact_original:
            # Show matching tier marked clearly as "Оригинал" (no AI)
            options.append({
                "id": f"pin-image:{img_url}",
                "kind": "image",
                "qualityLabel": tier_label,
                "container": container,
                "mimeType": mime,
                "resolution": f"{orig_w}×{orig_h}",
                "fps": None,
                "videoCodec": None,
                "audioCodec": None,
                "estimatedSizeBytes": orig_size,
                "hasAudio": False,
                "hasVideo": False,
                "requiresMuxing": False,
                "isOriginal": True,
                "upscaleMode": "original",
                "targetWidth": orig_w,
                "targetHeight": orig_h,
            })
        elif tier_px < short_side:
            # Genuine downscale — available without AI
            options.append({
                "id": f"pin-resize:{tw}x{th}:{img_url}",
                "kind": "image",
                "qualityLabel": tier_label,
                "container": container,
                "mimeType": mime,
                "resolution": f"{tw}×{th}",
                "fps": None,
                "videoCodec": None,
                "audioCodec": None,
                "estimatedSizeBytes": estimate_scaled_size(orig_size, orig_w, orig_h, tw, th),
                "hasAudio": False,
                "hasVideo": False,
                "requiresMuxing": False,
                "isOriginal": False,
                "upscaleMode": "available",
                "targetWidth": tw,
                "targetHeight": th,
            })
        else:
            # Higher than original — requires real AI Upscale (Real-ESRGAN)
            options.append({
                "id": f"pin-ai:{tw}x{th}:{img_url}",
                "kind": "image",
                "qualityLabel": tier_label,
                "container": container,
                "mimeType": mime,
                "resolution": f"{tw}×{th}",
                "fps": None,
                "videoCodec": None,
                "audioCodec": None,
                "estimatedSizeBytes": estimate_scaled_size(orig_size, orig_w, orig_h, tw, th),
                "hasAudio": False,
                "hasVideo": False,
                "requiresMuxing": False,
                "isOriginal": False,
                "upscaleMode": "ai-upscale" if ai_ready else "ai-unavailable",
                "targetWidth": tw,
                "targetHeight": th,
            })

    return options


def _save_image(img: Image.Image, out_path: str, ext: str) -> None:
    fmt_key = ext.lstrip(".").lower()
    if fmt_key in ("jpg", "jpeg"):
        if img.mode in ("RGBA", "LA", "P"):
            img = img.convert("RGB")
        img.save(out_path, format="JPEG", quality=95, optimize=True)
    elif fmt_key == "webp":
        img.save(out_path, format="WEBP", quality=92, method=6)
    else:
        img.save(out_path, format="PNG", optimize=True)


def downscale_image_file(src_path: str, out_path: str, target_w: int, target_h: int, ext: str) -> tuple[int, int]:
    """Cleanly downscale an image without cropping, preserving aspect ratio."""
    with Image.open(src_path) as img:
        resized = img.resize((target_w, target_h), Image.Resampling.LANCZOS)
        _save_image(resized, out_path, ext)
        return resized.size


def upscale_image_ai(
    src_path: str,
    out_path: str,
    target_w: int,
    target_h: int,
    ext: str,
    work_dir: str,
    *,
    on_progress: Callable[[float, str], None] | None = None,
    cancel_event: threading.Event | None = None,
    set_proc: Callable[[subprocess.Popen[str] | None], None] | None = None,
) -> tuple[int, int, str]:
    """Upscale an image using real Real-ESRGAN ncnn-vulkan Super Resolution.

    Returns (final_width, final_height, engine_description).
    Raises RuntimeError on any failure — never falls back to fake resizing.
    """
    bin_path = find_realesrgan_binary()
    if not bin_path:
        raise RuntimeError(
            "AI-модель Real-ESRGAN недоступна на сервере. Вы можете скачать оригинальное изображение без увеличения."
        )
    models_dir = os.path.join(os.path.dirname(bin_path), "models")
    if not os.path.isfile(os.path.join(models_dir, "realesrgan-x4plus.bin")):
        raise RuntimeError(
            "Файлы модели Real-ESRGAN не найдены. Вы можете скачать оригинальное изображение без увеличения."
        )

    if on_progress:
        on_progress(25.0, "Подготовка изображения")

    with Image.open(src_path) as orig_img:
        orig_w, orig_h = orig_img.size
        if orig_w * orig_h > MAX_INPUT_PIXELS:
            raise RuntimeError(
                f"Изображение слишком велико для AI-обработки ({orig_w}×{orig_h}). Скачайте оригинал."
            )
        # If target does not exceed original, skip AI completely
        if target_w <= orig_w and target_h <= orig_h:
            final_w, final_h = downscale_image_file(src_path, out_path, target_w, target_h, ext)
            return final_w, final_h, "original/downscale"

        prep_in = os.path.join(work_dir, "_ai_input.png")
        ai_out = os.path.join(work_dir, "_ai_output.png")
        has_alpha = orig_img.mode in ("RGBA", "LA")
        orig_img.convert("RGBA" if has_alpha else "RGB").save(prep_in, format="PNG")

    cmd = [
        bin_path,
        "-i", prep_in,
        "-o", ai_out,
        "-n", "realesrgan-x4plus",
        "-s", "4",
        "-t", MAX_TILE_SIZE,
        "-f", "png",
    ]

    with _UPSCALE_LOCK:
        if cancel_event and cancel_event.is_set():
            raise RuntimeError("AI-обработка отменена.")

        if on_progress:
            on_progress(30.0, "AI-улучшение (Real-ESRGAN)")

        proc = subprocess.Popen(
            cmd,
            stdout=subprocess.PIPE,
            stderr=subprocess.STDOUT,
            text=True,
            cwd=os.path.dirname(bin_path),
            bufsize=1,
        )
        if set_proc:
            set_proc(proc)

        last_err = ""
        try:
            assert proc.stdout is not None
            for line in proc.stdout:
                if cancel_event and cancel_event.is_set():
                    proc.terminate()
                    raise RuntimeError("AI-обработка отменена.")
                line = line.strip()
                if not line:
                    continue
                last_err = line
                m = PROGRESS_PERCENT_RE.search(line)
                if m and on_progress:
                    ai_pct = max(0.0, min(100.0, float(m.group(1).replace(",", "."))))
                    mapped = 30.0 + (ai_pct * 0.58)  # 30% -> 88%
                    on_progress(mapped, f"AI-улучшение (Real-ESRGAN) · {int(round(ai_pct))}%")
            rc = proc.wait(timeout=AI_TIMEOUT_SECONDS)
        except subprocess.TimeoutExpired:
            proc.kill()
            raise RuntimeError("Превышено время AI-обработки. Попробуйте скачать оригинал.")
        finally:
            if set_proc:
                set_proc(None)

        if rc != 0 or not os.path.isfile(ai_out) or os.path.getsize(ai_out) == 0:
            raise RuntimeError(
                f"Ошибка AI-улучшения Real-ESRGAN: {last_err or f'exit code {rc}'}. Попробуйте скачать оригинал."
            )

    if on_progress:
        on_progress(92.0, "Сохранение готового файла")

    with Image.open(ai_out) as up_img:
        if up_img.size != (target_w, target_h):
            final_img = up_img.resize((target_w, target_h), Image.Resampling.LANCZOS)
        else:
            final_img = up_img
        _save_image(final_img, out_path, ext)
        final_w, final_h = final_img.size

    # Clean up temporary intermediate PNGs
    for tmp in (prep_in, ai_out):
        try:
            if os.path.isfile(tmp):
                os.remove(tmp)
        except OSError:
            pass

    return final_w, final_h, "Real-ESRGAN x4plus (ncnn-vulkan)"
