# Запуск бесплатного Cloudflare Quick Tunnel (0 ₽, без домена и без аккаунта)
# После запуска скопируйте выведенный URL вида https://xxxx.trycloudflare.com
# и укажите его как переменную сборки VITE_BACKEND_URL в Cloudflare Workers Builds.
$ErrorActionPreference = "Stop"

$cf = Get-Command cloudflared -ErrorAction SilentlyContinue
if ($cf) {
    & $cf.Source tunnel --protocol http2 --url http://127.0.0.1:8000
} elseif ($env:CLOUDFLARED_BIN -and (Test-Path $env:CLOUDFLARED_BIN)) {
    & $env:CLOUDFLARED_BIN tunnel --protocol http2 --url http://127.0.0.1:8000
} else {
    Write-Host "cloudflared не найден. Скачайте официальный бинарник:" -ForegroundColor Yellow
    Write-Host "https://github.com/cloudflare/cloudflared/releases/latest/download/cloudflared-windows-amd64.exe"
    exit 1
}
