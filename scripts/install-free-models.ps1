# Instala la configuración de 20 modelos gratuitos para OpenCode / Claude Code / Qwen Code.
# Seguro e idempotente: hace merge, no borra hooks/plugins existentes.
# Uso:
#   powershell -ExecutionPolicy Bypass -File ./scripts/install-free-models.ps1
#   powershell -ExecutionPolicy Bypass -File ./scripts/install-free-models.ps1 -TargetProject "C:\ruta\proyecto"

param(
  [string]$TargetProject = "",
  [switch]$SkipClaude,
  [switch]$SkipOpenCode
)

$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$freeModelsPath = Join-Path $root ".omnicode\free-models.yaml"
$openCodeTemplate = Join-Path $root "opencode.json"

function Write-Ok($msg) { Write-Host "[ok] $msg" -ForegroundColor Green }
function Write-Warn($msg) { Write-Host "[warn] $msg" -ForegroundColor Yellow }
function Write-Info($msg) { Write-Host "[info] $msg" -ForegroundColor Cyan }

Write-Host "== OmniCode: instalar 20 modelos gratuitos ==" -ForegroundColor Cyan
Write-Host "Fuente: $freeModelsPath"
Write-Host ""

# --- OpenCode ---
if (-not $SkipOpenCode) {
  $ocTargets = @()
  # global opencode config
  $ocGlobal = Join-Path $env:USERPROFILE ".config\opencode\opencode.json"
  $ocTargets += $ocGlobal
  # local project
  $ocTargets += (Join-Path $root "opencode.json")
  # target project
  if ($TargetProject -and (Test-Path $TargetProject)) {
    $ocTargets += (Join-Path $TargetProject "opencode.json")
  }
  # home root (compat)
  $ocTargets += (Join-Path $env:USERPROFILE "opencode.json")

  foreach ($dest in $ocTargets | Select-Object -Unique) {
    try {
      $destDir = Split-Path -Parent $dest
      if (!(Test-Path $destDir)) { New-Item -ItemType Directory -Force -Path $destDir | Out-Null }
      if (Test-Path $dest) {
        # merge: preserve existing keys, overwrite provider/model with free-models template
        $existing = Get-Content $dest -Raw | ConvertFrom-Json
        $template = Get-Content $openCodeTemplate -Raw | ConvertFrom-Json
        $existing | Add-Member -NotePropertyName "model" -NotePropertyValue $template.model -Force
        $existing | Add-Member -NotePropertyName "provider" -NotePropertyValue $template.provider -Force
        $existing | ConvertTo-Json -Depth 30 | Set-Content -Path $dest -Encoding UTF8
        Write-Ok "OpenCode merge: $dest"
      } else {
        Copy-Item $openCodeTemplate $dest -Force
        Write-Ok "OpenCode creado: $dest"
      }
    } catch {
      Write-Warn "OpenCode no actualizado en $dest : $($_.Exception.Message)"
    }
  }
}

# --- Claude Code ---
if (-not $SkipClaude) {
  $claudeSettings = Join-Path $env:USERPROFILE ".claude\settings.json"
  try {
    $claudeDir = Split-Path -Parent $claudeSettings
    if (!(Test-Path $claudeDir)) { New-Item -ItemType Directory -Force -Path $claudeDir | Out-Null }

    $settings = $null
    if (Test-Path $claudeSettings) {
      $settings = Get-Content $claudeSettings -Raw | ConvertFrom-Json
    } else {
      $settings = [PSCustomObject]@{}
    }

    # Set OpenRouter-compatible Anthropic endpoint for Claude Code
    $anthropic = [PSCustomObject]@{
      base_url = "https://openrouter.ai/api/anthropic"
      default_sonnet_model = "nvidia/nemotron-3.5-lightning:free"
      default_opus_model = "nvidia/nemotron-3-ultra-550b-a55b:free"
      default_haiku_model = "liquid/lfm-3-1.7b:free"
    }
    $settings | Add-Member -NotePropertyName "anthropic" -NotePropertyValue $anthropic -Force

    # Store model catalog metadata (non-destructive, informational)
    $catalog = [PSCustomObject]@{
      source = ".omnicode/free-models.yaml"
      rotation_strategy = "round_robin"
      max_daily_requests = 50
      max_requests_per_minute = 20
      fallback_on_rate_limit = $true
      primary_1m_plus = @(
        "gemini-3.7-flash","gemini-3.8-flash","gemini-3.6-flash",
        "nvidia/nemotron-3-ultra-550b-a55b:free","nvidia/nemotron-3.5-super-vl:free","nvidia/nemotron-3.5-lightning:free",
        "particle-ai/particle-1:free","scaledown/toolcall:free","z-ai/glm-latest:free","stealth/crouton-alpha","opencode/beam-free"
      )
      backup_256k_512k = @(
        "dots-studio/dots-3-note-preview:free","google/gemma-4-31b-it:free","google/gemma-4-26b-a4b-it:free",
        "recursive/flint-v1.1:free","xingchen-agi/xing4.0-29b-a4b:free","liquid/lfm-3-1.7b:free",
        "cohere/north-mini-code:free","nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free","opencode/deepseek-v4.1-flash-free"
      )
    }
    $settings | Add-Member -NotePropertyName "omnicode_free_models" -NotePropertyValue $catalog -Force

    $settings | ConvertTo-Json -Depth 30 | Set-Content -Path $claudeSettings -Encoding UTF8
    Write-Ok "Claude Code settings actualizado: $claudeSettings"
  } catch {
    Write-Warn "Claude Code no actualizado: $($_.Exception.Message)"
  }
}

# --- OpenCode rate-limit fallback (rotación automática al agotarse cuota) ---
$rlTemplate = Join-Path $root ".opencode\rate-limit-fallback.json"
if (Test-Path $rlTemplate) {
  foreach ($dest in @(
    (Join-Path $env:USERPROFILE ".opencode\rate-limit-fallback.json"),
    (Join-Path $env:USERPROFILE ".config\opencode\rate-limit-fallback.json")
  )) {
    try {
      $destDir = Split-Path -Parent $dest
      if (!(Test-Path $destDir)) { New-Item -ItemType Directory -Force -Path $destDir | Out-Null }
      Copy-Item $rlTemplate $dest -Force
      Write-Ok "Rate-limit fallback: $dest"
    } catch {
      Write-Warn "Rate-limit fallback no actualizado en $dest : $($_.Exception.Message)"
    }
  }
} else {
  Write-Warn "No se encontró plantilla rate-limit-fallback.json en $rlTemplate"
}

# --- Qwen Code / Gemini CLI / otros (instrucciones + env) ---
Write-Host ""
Write-Info "Qwen Code / Gemini CLI / otras IAs compatibles:"
Write-Host "  - Usa el endpoint OpenRouter: https://openrouter.ai/api/v1"
Write-Host "  - Modelo por defecto sugerido: nvidia/nemotron-3.5-lightning:free"
Write-Host "  - Variable: OPENROUTER_API_KEY (opcional para :free, recomendado para mayor cuota)"
Write-Host "  - Para Google AI Studio: GOOGLE_API_KEY + modelos gemini-3.7/3.8/3.6-flash"
Write-Host ""
Write-Info "Rotación automática OpenCode: plugin rate-limit-fallback + .opencode/rate-limit-fallback.json"
Write-Info "Límites: 20 req/min, 50 req/día (1000/día si recargaste `$10 en OpenRouter)"
Write-Info "Cambiar modelo en OpenCode: /models"
Write-Info "Cambiar modelo en Claude Code: /model o edita .claude/settings.json"
Write-Host ""
Write-Ok "Listo. Fuente única: .omnicode/free-models.yaml"
