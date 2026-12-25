# OmniCode launcher: unifica OpenCode + Qwen Code bajo una sola entrada
param(
  [ValidateSet("auto","opencode","qwen-code","claude")]
  [string]$Engine = "auto",
  [string]$Path = ".",
  [switch]$PrintOnly
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

function Has-Cmd($name) { $null -ne (Get-Command $name -ErrorAction SilentlyContinue) }

$chosen = $Engine
if ($Engine -eq "auto") {
  if (Has-Cmd "opencode") { $chosen = "opencode" }
  elseif (Has-Cmd "claude") { $chosen = "claude" }
  elseif (Has-Cmd "qwen") { $chosen = "qwen-code" }
  else { $chosen = "none" }
}

Write-Host "OmniCode launcher" -ForegroundColor Cyan
Write-Host "  engine: $chosen" -ForegroundColor DarkGray
Write-Host "  config: omnicode.config.yaml" -ForegroundColor DarkGray
Write-Host "  routing: .omnicode/model-profiles.yaml" -ForegroundColor DarkGray

if ($chosen -eq "opencode") {
  $cmd = "opencode `"$Path`""
  if ($PrintOnly) { Write-Output $cmd; exit 0 }
  Write-Host "Lanzando OpenCode (runtime principal)..." -ForegroundColor Green
  & opencode $Path
  exit $LASTEXITCODE
}

if ($chosen -eq "qwen-code") {
  $cmd = "qwen"
  if ($PrintOnly) { Write-Output $cmd; exit 0 }
  Write-Host "Lanzando Qwen Code (runtime alterno)..." -ForegroundColor Green
  Set-Location $Path
  & qwen
  exit $LASTEXITCODE
}

if ($chosen -eq "claude") {
  $cmd = "claude"
  if ($PrintOnly) { Write-Output $cmd; exit 0 }
  Write-Host "Lanzando Claude Code (runtime compat)..." -ForegroundColor Green
  Set-Location $Path
  & claude
  exit $LASTEXITCODE
}

Write-Host "No se encontró 'opencode', 'claude' ni 'qwen' en PATH." -ForegroundColor Yellow
Write-Host "Instala uno de estos (recomendado OpenCode):" -ForegroundColor Yellow
Write-Host "  OpenCode:  irm https://opencode.ai/install | iex  (o ver README de OpenCode)" 
Write-Host "  Qwen Code: curl -fsSL https://qwen-code-assets.oss-cn-hangzhou.aliyuncs.com/installation/install-qwen-standalone.sh | bash"
Write-Host "Luego vuelve a ejecutar: ./scripts/omnicode.ps1"
exit 1
