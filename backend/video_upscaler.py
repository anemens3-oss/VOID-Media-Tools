"""Modular AI Video Super Resolution pipeline for VOID Media Tools.

Uses official `realesrgan-ncnn-vulkan` (MIT / BSD-3-Clause) with the
`realesr-animevideov3` (x2/x3/x4) model trained for video frame sequences.
Processes frames in small batches so the model loads once per batch, disk
usage stays bounded, and cancellation works cleanly between batches.

NOTE: Frame-by-frame Real-ESRGAN is NOT a recurrent temporal VSR network
like BasicVSR++ or RealBasicVSR. Minor shimmer on fine textures is possible.
Never silently falls back to plain FFmpeg scaling if AI is unavailable.
"""

from __future__ import annotations

import json
import math
import os
import shutil
import subprocess
import threading
from typing import Any, Callable

from .upscaler import (
    MAX_TILE_SIZE,
    find_realesrgan_binary,
    is_ai_upscale_available,
)

VIDEO_BATCH_SIZE = max(4, int(os.environ.get("VOID_VIDEO_BATCH_SIZE", "24")))
MIN_FREE_DISK_BYTES = int(os.environ.get("VOID_MIN_FREE_DISK_BYTES", str(1200 * 1024 * 1024)))  # 1.2 GB
MAX_VIDEO_DURATION_SEC = float(os.environ.get("VOID_AI_VIDEO_MAX_DURATION", "120"))  # Safety cap: 2 min
AI_BATCH_TIMEOUT_SEC = max(120, int(os.environ.get("VOID_AI_BATCH_TIMEOUT", "600")))

VIDEO_RESOLUTION_TIERS: list[tuple[str, int]] = [
    ("360p", 360),
    ("480p", 480),
    ("720p HD", 720),
    ("1080p Full HD", 1080),
    ("1440p 2K", 1440),
    ("2160p 4K", 2160),
]

_VIDEO_UPSCALE_LOCK = threading.Lock()


def is_ai_video_upscale_available() -> bool:
    bin_path = find_realesrgan_binary()
    if not bin_path:
        return False
    models_dir = os.path.join(os.path.dirname(bin_path), "models")
    return os.path.isfile(os.path.join(models_dir, "realesr-animevideov3-x2.bin")) and is_ai_upscale_available()


def compute_video_target(orig_w: int, orig_h: int, tier_px: int) -> tuple[int, int]:
    """Compute orientation- and aspect-preserving even dimensions (never crops)."""
    if orig_w <= 0 or orig_h <= 0:
        return (tier_px, tier_px)
    if orig_w >= orig_h:
        target_h = tier_px
        target_w = max(2, int(round(orig_w * (target_h / orig_h))))
    else:
        # Preserve portrait / vertical orientation!
        target_w = tier_px
        target_h = max(2, int(round(orig_h * (target_w / orig_w))))
    target_w = target_w if target_w % 2 == 0 else target_w + 1
    target_h = target_h if target_h % 2 == 0 else target_h + 1
    return (target_w, target_h)


def estimate_video_ai_seconds(duration: float | None, fps: float | None, target_w: int, target_h: int) -> int | None:
    """Rough conservative estimate on mid-range Vulkan GPU (e.g. RX 580)."""
    if not duration or duration <= 0:
        return None
    eff_fps = fps if (fps and fps > 0) else 30.0
    frames = max(1, int(math.ceil(duration * eff_fps)))
    pixels = target_w * target_h
    # Approximate seconds/frame for realesr-animevideov3 on RX 580 Vulkan
    sec_per_frame = 0.08 if pixels <= 1280 * 720 else 0.16 if pixels <= 1920 * 1080 else 0.32 if pixels <= 2560 * 1440 else 0.65
    return max(10, int(round(frames * sec_per_frame + 6)))


def build_pinterest_video_options(
    *,
    format_id: str,
    orig_w: int,
    orig_h: int,
    fps: float | None,
    duration: float | None,
    vcodec: str | None,
    acodec: str | None,
    orig_size: int | None,
) -> list[dict[str, Any]]:
    """Build original + genuine AI Video Upscale options for Pinterest video."""
    options: list[dict[str, Any]] = []
    short_side = min(orig_w, orig_h)
    ai_ready = is_ai_video_upscale_available()
    round_fps = round(fps) if fps else None

    for tier_label, tier_px in VIDEO_RESOLUTION_TIERS:
        tw, th = compute_video_target(orig_w, orig_h, tier_px)
        is_exact_original = abs(tw - orig_w) <= 4 and abs(th - orig_h) <= 4

        if is_exact_original or tier_px < short_side:
            # Original (or lower-than-original available via FFmpeg if explicitly wanted)
            if is_exact_original:
                options.append({
                    "id": format_id,
                    "kind": "video",
                    "qualityLabel": tier_label,
                    "container": "MP4",
                    "mimeType": "video/mp4",
                    "resolution": f"{orig_w}×{orig_h}",
                    "fps": round_fps,
                    "videoCodec": vcodec,
                    "audioCodec": acodec or "aac",
                    "estimatedSizeBytes": orig_size,
                    "hasAudio": True,
                    "hasVideo": True,
                    "requiresMuxing": False,
                    "isOriginal": True,
                    "upscaleMode": "original",
                    "targetWidth": orig_w,
                    "targetHeight": orig_h,
                    "estimatedSeconds": None,
                })
        else:
            # Higher than original — requires real AI Video Upscale
            scale_ratio = (tw * th) / max(1, orig_w * orig_h)
            est_size = int(round(orig_size * (scale_ratio ** 0.72))) if orig_size else None
            options.append({
                "id": f"pin-vid-ai:{tw}x{th}:{format_id}",
                "kind": "video",
                "qualityLabel": tier_label,
                "container": "MP4",
                "mimeType": "video/mp4",
                "resolution": f"{tw}×{th}",
                "fps": round_fps,
                "videoCodec": "h264 (Real-ESRGAN)",
                "audioCodec": acodec or "aac",
                "estimatedSizeBytes": est_size,
                "hasAudio": True,
                "hasVideo": True,
                "requiresMuxing": True,
                "isOriginal": False,
                "upscaleMode": "ai-upscale" if ai_ready else "ai-unavailable",
                "targetWidth": tw,
                "targetHeight": th,
                "estimatedSeconds": estimate_video_ai_seconds(duration, fps, tw, th),
            })

    # Always make sure the true source resolution appears first if it doesn't match a standard tier
    if not any(o["upscaleMode"] == "original" for o in options):
        options.insert(0, {
            "id": format_id,
            "kind": "video",
            "qualityLabel": f"Оригинал ({short_side}p)",
            "container": "MP4",
            "mimeType": "video/mp4",
            "resolution": f"{orig_w}×{orig_h}",
            "fps": round_fps,
            "videoCodec": vcodec,
            "audioCodec": acodec or "aac",
            "estimatedSizeBytes": orig_size,
            "hasAudio": True,
            "hasVideo": True,
            "requiresMuxing": False,
            "isOriginal": True,
            "upscaleMode": "original",
            "targetWidth": orig_w,
            "targetHeight": orig_h,
            "estimatedSeconds": None,
        })

    return options


def probe_video_info(path: str) -> dict[str, Any]:
    r = subprocess.run(
        ["ffprobe", "-v", "error", "-print_format", "json", "-show_format", "-show_streams", path],
        capture_output=True,
        text=True,
    )
    if r.returncode != 0:
        raise RuntimeError(f"ffprobe error: {r.stderr.strip()}")
    data = json.loads(r.stdout)
    streams = data.get("streams") or []
    vstream = next((s for s in streams if s.get("codec_type") == "video"), None)
    astream = next((s for s in streams if s.get("codec_type") == "audio"), None)
    if not vstream:
        raise RuntimeError("В исходном файле не найден видеопоток.")

    fps_str = vstream.get("r_frame_rate") or vstream.get("avg_frame_rate") or "30/1"
    if "/" in fps_str:
        num, den = fps_str.split("/", 1)
        fps = float(num) / float(den) if float(den) != 0 else 30.0
    else:
        fps = float(fps_str)

    duration = float(data.get("format", {}).get("duration") or vstream.get("duration") or 0.0)
    return {
        "width": int(vstream["width"]),
        "height": int(vstream["height"]),
        "fps": fps,
        "fps_raw": fps_str,
        "duration": duration,
        "vcodec": vstream.get("codec_name"),
        "has_audio": astream is not None,
        "acodec": astream.get("codec_name") if astream else None,
    }


def _check_disk_space(path: str) -> None:
    _, _, free = shutil.disk_usage(path)
    if free < MIN_FREE_DISK_BYTES:
        raise RuntimeError(
            f"Недостаточно свободного места на диске для AI-обработки видео "
            f"(свободно {free / (1024**3):.2f} ГБ, требуется минимум {MIN_FREE_DISK_BYTES / (1024**3):.2f} ГБ)."
        )


def _select_video_scale(orig_w: int, orig_h: int, target_w: int, target_h: int) -> int:
    ratio = max(target_w / max(1, orig_w), target_h / max(1, orig_h))
    if ratio <= 2.0:
        return 2
    if ratio <= 3.0:
        return 3
    return 4


def upscale_video_ai(
    src_path: str,
    out_path: str,
    target_w: int,
    target_h: int,
    work_dir: str,
    *,
    on_progress: Callable[[float, str], None] | None = None,
    cancel_event: threading.Event | None = None,
    set_proc: Callable[[subprocess.Popen[str] | None], None] | None = None,
) -> dict[str, Any]:
    """Run real batch Real-ESRGAN AI Video Upscaling preserving FPS, orientation & audio."""
    bin_path = find_realesrgan_binary()
    if not bin_path or not is_ai_video_upscale_available():
        raise RuntimeError(
            "AI-модель для видео (realesr-animevideov3 / Real-ESRGAN) недоступна на сервере. Вы можете скачать оригинал."
        )
    if not shutil.which("ffmpeg") or not shutil.which("ffprobe"):
        raise RuntimeError("Для сборки AI-видео требуются FFmpeg и FFprobe на сервере.")

    _check_disk_space(work_dir)
    info = probe_video_info(src_path)
    orig_w, orig_h = info["width"], info["height"]
    fps_raw = info["fps_raw"]
    duration = info["duration"]
    has_audio = info["has_audio"]

    if duration > MAX_VIDEO_DURATION_SEC:
        raise RuntimeError(
            f"Видео слишком длинное для AI-обработки ({int(duration)} сек, лимит {int(MAX_VIDEO_DURATION_SEC)} сек). Скачайте оригинал."
        )

    # Safety: never upscale higher than needed or distort aspect ratio
    scale_factor = _select_video_scale(orig_w, orig_h, target_w, target_h)
    frames_in = os.path.join(work_dir, "_v_frames_in")
    frames_ai = os.path.join(work_dir, "_v_frames_ai")
    os.makedirs(frames_in, exist_ok=True)
    os.makedirs(frames_ai, exist_ok=True)

    with _VIDEO_UPSCALE_LOCK:
        try:
            # Stage 2: Extract frames
            if cancel_event and cancel_event.is_set():
                raise RuntimeError("Обработка отменена.")
            if on_progress:
                on_progress(18.0, "Извлечение кадров")

            ext_cmd = [
                "ffmpeg", "-y", "-v", "error",
                "-i", src_path,
                "-fps_mode", "passthrough",
                os.path.join(frames_in, "frame_%06d.png"),
            ]
            p_ext = subprocess.Popen(ext_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            if set_proc:
                set_proc(p_ext)
            _, err_ext = p_ext.communicate()
            if set_proc:
                set_proc(None)
            if cancel_event and cancel_event.is_set():
                raise RuntimeError("Обработка отменена.")
            if p_ext.returncode != 0:
                raise RuntimeError(f"Ошибка извлечения кадров: {err_ext.strip()}")

            frame_files = sorted(f for f in os.listdir(frames_in) if f.endswith(".png"))
            total_frames = len(frame_files)
            if total_frames == 0:
                raise RuntimeError("Не удалось извлечь кадры из видео.")

            # Stage 3: Process frames in batches (model loads ONCE per batch)
            num_batches = math.ceil(total_frames / VIDEO_BATCH_SIZE)
            for b_idx in range(num_batches):
                if cancel_event and cancel_event.is_set():
                    raise RuntimeError("Обработка отменена.")
                _check_disk_space(work_dir)

                start = b_idx * VIDEO_BATCH_SIZE
                batch = frame_files[start:start + VIDEO_BATCH_SIZE]
                batch_in = os.path.join(work_dir, "_batch_in")
                batch_out = os.path.join(work_dir, "_batch_out")
                shutil.rmtree(batch_in, ignore_errors=True)
                shutil.rmtree(batch_out, ignore_errors=True)
                os.makedirs(batch_in, exist_ok=True)
                os.makedirs(batch_out, exist_ok=True)

                for fname in batch:
                    shutil.move(os.path.join(frames_in, fname), os.path.join(batch_in, fname))

                if on_progress:
                    done_before = start
                    pct = 25.0 + (done_before / total_frames) * 53.0
                    on_progress(pct, f"AI-улучшение · кадры {done_before}/{total_frames}")

                ai_cmd = [
                    bin_path,
                    "-i", batch_in,
                    "-o", batch_out,
                    "-n", "realesr-animevideov3",
                    "-s", str(scale_factor),
                    "-t", MAX_TILE_SIZE,
                    "-f", "png",
                ]
                proc = subprocess.Popen(
                    ai_cmd,
                    stdout=subprocess.PIPE,
                    stderr=subprocess.STDOUT,
                    text=True,
                    cwd=os.path.dirname(bin_path),
                )
                if set_proc:
                    set_proc(proc)
                try:
                    out_txt, _ = proc.communicate(timeout=AI_BATCH_TIMEOUT_SEC)
                except subprocess.TimeoutExpired:
                    proc.kill()
                    raise RuntimeError("Превышено время AI-обработки пакета кадров.")
                finally:
                    if set_proc:
                        set_proc(None)

                if cancel_event and cancel_event.is_set():
                    raise RuntimeError("Обработка отменена.")
                if proc.returncode != 0:
                    tail = (out_txt or "").strip().splitlines()[-1] if out_txt else f"exit code {proc.returncode}"
                    raise RuntimeError(f"Ошибка AI-обработки видео (Real-ESRGAN): {tail}")

                for fname in batch:
                    src_ai = os.path.join(batch_out, fname)
                    if not os.path.isfile(src_ai):
                        raise RuntimeError(f"AI-движок не создал кадр {fname}.")
                    shutil.move(src_ai, os.path.join(frames_ai, fname))

                # Delete batch dirs immediately to keep disk footprint low
                shutil.rmtree(batch_in, ignore_errors=True)
                shutil.rmtree(batch_out, ignore_errors=True)

                if on_progress:
                    done_after = start + len(batch)
                    pct = 25.0 + (done_after / total_frames) * 53.0
                    on_progress(pct, f"AI-улучшение · кадры {done_after}/{total_frames}")

            # Stage 4: Assemble video at exact original FPS and target dimensions (no crop)
            if cancel_event and cancel_event.is_set():
                raise RuntimeError("Обработка отменена.")
            if on_progress:
                on_progress(80.0, "Обработка и сборка видео")

            silent_out = os.path.join(work_dir, "_ai_silent.mp4")
            enc_cmd = [
                "ffmpeg", "-y", "-v", "error",
                "-framerate", fps_raw,
                "-i", os.path.join(frames_ai, "frame_%06d.png"),
                "-vf", f"scale={target_w}:{target_h}:flags=lanczos",
                "-c:v", "libx264",
                "-preset", "medium",
                "-crf", "18",
                "-pix_fmt", "yuv420p",
                "-movflags", "+faststart",
                silent_out,
            ]
            p_enc = subprocess.Popen(enc_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
            if set_proc:
                set_proc(p_enc)
            _, err_enc = p_enc.communicate()
            if set_proc:
                set_proc(None)
            if cancel_event and cancel_event.is_set():
                raise RuntimeError("Обработка отменена.")
            if p_enc.returncode != 0:
                raise RuntimeError(f"Ошибка сборки видео (FFmpeg): {err_enc.strip()}")

            # Stage 5: Restore original audio track with exact sync
            if on_progress:
                on_progress(92.0, "Восстановление аудиодорожки")

            if has_audio:
                mux_cmd = [
                    "ffmpeg", "-y", "-v", "error",
                    "-i", silent_out,
                    "-i", src_path,
                    "-map", "0:v:0",
                    "-map", "1:a:0?",
                    "-c:v", "copy",
                    "-c:a", "aac",
                    "-b:a", "192k",
                    "-shortest",
                    "-movflags", "+faststart",
                    out_path,
                ]
                p_mux = subprocess.Popen(mux_cmd, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
                if set_proc:
                    set_proc(p_mux)
                _, err_mux = p_mux.communicate()
                if set_proc:
                    set_proc(None)
                if p_mux.returncode != 0:
                    raise RuntimeError(f"Ошибка восстановления аудиодорожки: {err_mux.strip()}")
            else:
                shutil.move(silent_out, out_path)

            # Stage 6: Verify final output
            if on_progress:
                on_progress(97.0, "Подготовка файла")
            final_info = probe_video_info(out_path)
            return {
                **final_info,
                "model": f"realesr-animevideov3-x{scale_factor} (ncnn-vulkan)",
                "frames": total_frames,
            }
        finally:
            for d in (frames_in, frames_ai, os.path.join(work_dir, "_batch_in"), os.path.join(work_dir, "_batch_out")):
                shutil.rmtree(d, ignore_errors=True)
            silent_tmp = os.path.join(work_dir, "_ai_silent.mp4")
            if os.path.isfile(silent_tmp):
                try:
                    os.remove(silent_tmp)
                except OSError:
                    pass
