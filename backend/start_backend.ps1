# Запуск локального FastAPI backend VOID Media Tools (Windows)
# По умолчанию слушает 127.0.0.1:8000 — безопасно для работы через Cloudflare Tunnel.
$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
Set-Location $repoRoot

if (-not $env:VOID_CORS_ORIGINS) {
    $env:VOID_CORS_ORIGINS = "http://localhost:5173,http://127.0.0.1:5173,https://void-media-tools.anemens3.workers.dev"
}

$venvScripts = if ($env:VOID_VENV_SCRIPTS) {
    $env:VOID_VENV_SCRIPTS
} else {
    Join-Path $repoRoot ".venv\Scripts"
}

if (Test-Path $venvScripts) {
    $env:PATH = "$venvScripts;$env:PATH"
    & (Join-Path $venvScripts "uvicorn.exe") backend.main:app --host 127.0.0.1 --port 8000
} else {
    python -m uvicorn backend.main:app --host 127.0.0.1 --port 8000
}
