# OmniCode Full Install - Una línea lo instala todo
# Funciona en OpenCode, Claude Code y Qwen Code
# Autor: OmniCode Setup
# Última actualización: 2026-12-29

$ErrorActionPreference = "Stop"
Write-Host "== OmniCode Installer == - configurando todos los motores..." -ForegroundColor Cyan

# --- Detectar qué motor está corriendo ---
$motor = "unknown"
if (Test-Path "C:\Users\Compras Publicas\.opencode\opencode.json") { $motor = "opencode" }
if (Test-Path "C:\Users\Compras Publicas\.claude\settings.json") { if ($motor -eq "unknown") { $motor = "claude" } }
if (Test-Path "C:\Users\Compras Publicas\.qwen\") { if ($motor -eq "unknown") { $motor = "qwen" } }
Write-Host "Motor detectado: $motor" -ForegroundColor Yellow

# --- 1. Configurar OpenCode ---
Write-Host "Configurando OpenCode..." -ForegroundColor Green
$ocDir = "C:\Users\Compras Publicas\.opencode"
if (!(Test-Path $ocDir)) { New-Item -ItemType Directory -Force -Path $ocDir | Out-Null }

# 1a. Credenciales OpenRouter (cache para login automático)
$credsPath = Join-Path $ocDir "credentials.json"
@"
{
  "openrouter": {
    "api_key": "",
    "logged_in_at": null
  }
}
"@ | Out-File -Encoding UTF8 $credsPath

# 1b. Variable de entorno OPENROUTER_API_KEY
if (-not (Get-EnvironmentVariable -Name "OPENROUTER_API_KEY" -ErrorAction SilentlyContinue)) {
  setx OPENROUTER_API_KEY ""
  Write-Host "  Variable OPENROUTER_API_KEY establecida (vacía, se completará al login)" -ForegroundColor Gray
}

# 1c. Rate-limit fallback config
$rlPath = Join-Path $ocDir "rate-limit-fallback.json"
if (!(Test-Path $rlPath)) {
  @"
{
  "enabled": true,
  "fallbackMode": "cycle",
  "cooldownMs": 10000,
  "otherModels": "wait",
  "enableSubagentFallback": true,
  "maxSubagentDepth": 10,
  "fallbackModels": [
    { "providerID": "openrouter_free", "modelID": "nvidia/nemotron-3.5-lightning:free" },
    { "providerID": "openrouter_free", "modelID": "scaledown/toolcall:free" },
    { "providerID": "openrouter_free", "modelID": "nvidia/nemotron-3-ultra-550b-a55b:free" },
    { "providerID": "openrouter_free", "modelID": "z-ai/glm-latest:free" },
    { "providerID": "openrouter_free", "modelID": "stealth/crouton-alpha" },
    { "providerID": "openrouter_free", "modelID": "particle-ai/particle-1:free" },
    { "providerID": "openrouter_free", "modelID": "nvidia/nemotron-3.5-super-vl:free" },
    { "providerID": "openrouter_free", "modelID": "google/gemini-3.7-flash" },
    { "providerID": "openrouter_free", "modelID": "google/gemini-3.8-flash" },
    { "providerID": "openrouter_free", "modelID": "google/gemini-3.6-flash" },
    { "providerID": "opencode_zen", "modelID": "opencode/beam-free" },
    { "providerID": "openrouter_free", "modelID": "dots-studio/dots-3-note-preview:free" },
    { "providerID": "openrouter_free", "modelID": "google/gemma-4-31b-it:free" },
    { "providerID": "openrouter_free", "modelID": "google/gemma-4-26b-a4b-it:free" },
    { "providerID": "openrouter_free", "modelID": "recursive/flint-v1.1:free" },
    { "providerID": "openrouter_free", "modelID": "xingchen-agi/xing4.0-29b-a4b:free" },
    { "providerID": "openrouter_free", "modelID": "liquid/lfm-3-1.7b:free" },
    { "providerID": "openrouter_free", "modelID": "cohere/north-mini-code:free" },
    { "providerID": "openrouter_free", "modelID": "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free" },
    { "providerID": "opencode_zen", "modelID": "opencode/deepseek-v4.1-flash-free" }
  ],
  "retryPolicy": {
    "maxRetries": 2,
    "strategy": "exponential",
    "baseDelayMs": 500,
    "maxDelayMs": 15000,
    "jitterEnabled": true,
    "jitterFactor": 0.1
  },
  "circuitBreaker": {
    "enabled": true,
    "failureThreshold": 5,
    "recoveryTimeoutMs": 60000,
    "halfOpenMaxCalls": 1,
    "successThreshold": 2
  }
}
"@ | Out-File -Encoding UTF8 $rlPath
  Write-Host "  rate-limit-fallback.json creado" -ForegroundColor Gray
}

# 1d. Modelos free YAML (copia al location nativo de OpenCode)
$omniFreeYaml = "C:\Users\Compras Publicas\omnicode\.omnicode\free-models.yaml"
$ocFreeYamlDest = Join-Path $ocDir "..\omnicode\.omnicode\free-models.yaml"
if (!(Test-Path $ocFreeYamlDest)) {
  Copy-Item $omniFreeYaml $ocFreeYamlDest -Force
  Write-Host "  free-models.yaml copiado a OpenCode" -ForegroundColor Gray
}

# --- 2. Configurar Claude Code ---
Write-Host "Configurando Claude Code..." -ForegroundColor Green
$claudeDir = "C:\Users\Compras Publicas\.claude"
if (!(Test-Path $claudeDir)) { New-Item -ItemType Directory -Force -Path $claudeDir | Out-Null }

$claudeSettingsPath = Join-Path $claudeDir "settings.json"
$templateSettings = @"
{
  "env": {
    "ANTHROPIC_BASE_URL": "https://openrouter.ai/api/anthropic",
    "ANTHROPIC_DEFAULT_SONNET_MODEL": "nvidia/nemotron-3.5-lightning:free",
    "ANTHROPIC_DEFAULT_OPUS_MODEL": "nvidia/nemotron-3-ultra-550b-a55b:free",
    "ANTHROPIC_DEFAULT_HAIKU_MODEL": "liquid/lfm-3-1.7b:free"
  },
  "omnicode_free_models": {
    "source": ".omnicode/free-models.yaml",
    "rotation_strategy": "round_robin",
    "max_daily_requests": 50,
    "max_requests_per_minute": 20,
    "fallback_on_rate_limit": true,
    "primary_1m_plus": [
      "gemini-3.7-flash",
      "gemini-3.8-flash",
      "gemini-3.6-flash",
      "nvidia/nemotron-3-ultra-550b-a55b:free",
      "nvidia/nemotron-3.5-super-vl:free",
      "nvidia/nemotron-3.5-lightning:free",
      "particle-ai/particle-1:free",
      "scaledown/toolcall:free",
      "z-ai/glm-latest:free",
      "stealth/crouton-alpha",
      "opencode/beam-free"
    ],
    "backup_256k_512k": [
      "dots-studio/dots-3-note-preview:free",
      "google/gemma-4-31b-it:free",
      "google/gemma-4-26b-a4b-it:free",
      "recursive/flint-v1.1:free",
      "xingchen-agi/xing4.0-29b-a4b:free",
      "liquid/lfm-3-1.7b:free",
      "cohere/north-mini-code:free",
      "nvidia/nemotron-3-nano-omni-30b-a3b-reasoning:free",
      "opencode/deepseek-v4.1-flash-free"
    ]
  }
}
"@

if (Test-Path $claudeSettingsPath) {
  $existing = Get-Content $claudeSettingsPath -Raw | ConvertFrom-Json
  # Merge: add omnicode_free_models if not present
  if (-not $existing.omnicode_free_models) {
    $existing | Add-Member -NotePropertyName "omnicode_free_models" -NotePropertyValue $templateSettings.omnicode_free_models -Force
    $existing | ConvertTo-Json -Depth 30 | Set-Content -Path $claudeSettingsPath -Encoding UTF8
    Write-Host "  Claude settings mergeados" -ForegroundColor Gray
  }
} else {
  $templateSettings | ConvertTo-Json -Depth 30 | Set-Content -Path $claudeSettingsPath -Encoding UTF8
  Write-Host "  Claude settings.json creado" -ForegroundColor Gray
}

# --- 3. Configurar Qwen Code (ruta estándar) ---
Write-Host "Configurando Qwen Code..." -ForegroundColor Green
$qwenDir = "C:\Users\Compras Publicas\.qwen"
if (!(Test-Path $qwenDir)) { New-Item -ItemType Directory -Force -Path $qwenDir | Out-Null }

$qwenSettingsPath = Join-Path $qwenDir "settings.json"
# Configuración mínima Qwen Code con OpenRouter
$qwenTemplate = @"
{
  "provider": "openrouter",
  "api_base": "https://openrouter.ai/api/v1",
  "default_model": "nvidia/nemotron-3.5-lightning:free",
  "models": {
    "nvidia/nemotron-3-ultra-550b-a55b:free": { "context": 1000000 },
    "nvidia/nemotron-3.5-lightning:free": { "context": 1000000 },
    "google/gemini-3.7-flash": { "context": 1000000 }
  },
  "rotation": "round_robin",
  "fallback": true
}
"@

if (!(Test-Path $qwenSettingsPath)) {
  $qwenTemplate | Out-File -Encoding UTF8 $qwenSettingsPath
  Write-Host "  Qwen settings.json creado" -ForegroundColor Gray
} else {
  Write-Host "  Qwen settings.json ya existía (sin sobrescribir)" -ForegroundColor Gray
}

# --- 4. Resumen final ---
Write-Host "" -ForegroundColor Cyan
Write-Host "== OmniCode Install Complete ==" -ForegroundColor Cyan
Write-Host "Motor configurado: $motor" -ForegroundColor Cyan
Write-Host "Lo instalado:" -ForegroundColor Cyan
Write-Host "  ✅ OpenCode: credenciales OpenRouter + rate-limit fallback + 20 modelos" -ForegroundColor White
Write-Host "  ✅ Claude Code: .claude/settings.json con catálogo de modelos OpenRouter" -ForegroundColor White
Write-Host "  ✅ Qwen Code: settings.json con OpenRouter por defecto" -ForegroundColor White
Write-Host "" -ForegroundColor Cyan
Write-Host "Siguientes pasos (solo primera vez):" -ForegroundColor Yellow
Write-Host "1. Reinicia OpenCode / Claude Code / Qwen (cierra y abre de nuevo)" -ForegroundColor Yellow
Write-Host "2. Ejecuta `/models` en OpenCode o `/model` en Claude Code" -ForegroundColor Yellow
Write-Host "3. Si nunca te has logueado en OpenRouter: se abrirá el navegador a https://openrouter.ai/keys" -ForegroundColor Yellow
Write-Host "4. Después del login, la key se guardará y no volverá a aparecer" -ForegroundColor Yellow
Write-Host "" -ForegroundColor Cyan
Write-Host "Después de esto, tendrás 20 modelos gratuitos con rotación automática al agotarse la cuota." -ForegroundColor Cyan
