# OmniCode bootstrap (Windows PowerShell)
$ErrorActionPreference = "Stop"

Write-Host "== OmniCode bootstrap ==" -ForegroundColor Cyan
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

if (!(Test-Path ".omnicode/providers.yaml")) {
  Copy-Item ".omnicode/providers.example.yaml" ".omnicode/providers.yaml"
  Write-Host "Creado .omnicode/providers.yaml (completa tus API keys por env vars)." -ForegroundColor Yellow
} else {
  Write-Host ".omnicode/providers.yaml ya existe." -ForegroundColor DarkGray
}

Write-Host ""
Write-Host "Siguiente paso:" -ForegroundColor Green
Write-Host "1) (Opcional) Define variables de entorno para APIs pagas:"
Write-Host '   $env:DEEPSEEK_API_KEY="..."'
Write-Host '   $env:DASHSCOPE_API_KEY="..."'
Write-Host '   $env:ANTHROPIC_API_KEY="..."'
Write-Host "2) Para configurar 20 modelos GRATUITOS (OpenCode/Claude/Qwen):"
Write-Host "   powershell -ExecutionPolicy Bypass -File ./scripts/install-free-models.ps1"
Write-Host "3) Abre esta carpeta con OpenCode: opencode ."
Write-Host "4) Usa agente 'plan' para explorar y 'build' para implementar."
Write-Host ""
Write-Host "Estructura lista en: $root"
