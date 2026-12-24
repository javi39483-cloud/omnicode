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
Write-Host "1) Define variables de entorno (ej):"
Write-Host '   $env:DEEPSEEK_API_KEY="..."'
Write-Host '   $env:DASHSCOPE_API_KEY="..."'
Write-Host '   $env:ANTHROPIC_API_KEY="..."'
Write-Host "2) Abre esta carpeta con OpenCode: opencode ."
Write-Host "3) Usa agente 'plan' para explorar y 'build' para implementar."
Write-Host ""
Write-Host "Estructura lista en: $root"
