# Sync upstreams (OpenCode + Qwen Code) as shallow clones for reference/fusion work
param(
  [switch]$AsSubmodules
)
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root
New-Item -ItemType Directory -Force -Path "upstreams" | Out-Null

$repos = @(
  @{ name = "opencode"; url = "https://github.com/anomalyco/opencode.git"; ref = "dev" },
  @{ name = "qwen-code"; url = "https://github.com/QwenLM/qwen-code.git"; ref = "main" }
)

foreach ($r in $repos) {
  $path = Join-Path "upstreams" $r.name
  if (Test-Path $path) {
    Write-Host "[skip] $($r.name) ya existe" -ForegroundColor DarkGray
    continue
  }
  if ($AsSubmodules) {
    Write-Host "[submodule] $($r.name)" -ForegroundColor Cyan
    git submodule add $r.url $path
  } else {
    Write-Host "[clone shallow] $($r.name)" -ForegroundColor Cyan
    git clone --depth 1 --branch $($r.ref) $r.url $path
  }
}

Write-Host "Listo. Upstreams en $root\upstreams" -ForegroundColor Green
Write-Host "Nota: son referencias para fusionar ideas/adapters; no se mezclan licencias automáticamente."
