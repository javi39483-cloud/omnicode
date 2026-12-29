#!/usr/bin/env powershell
<#
.SYNOPSIS
Check which AI providers are available based on environment variables and config.

.USAGE
  powershell -ExecutionPolicy Bypass -File .\scripts\check-providers.ps1

.OUTPUT
  Reports available providers, their models, and which profiles can use them.
#>

Write-Host "=== OmniCode: Provider Status Check ===" -ForegroundColor Cyan
Write-Host ""

# Load config files
$root = "C:\Users\Compras Publicas\omnicode"
$providersYaml = Get-Content -Path "$root\.omnicode\providers.yaml" -Raw

# Helper to check if env var is set
function Has-Key {
    param([string]$varName)
    return $env[$varName] -ne $null -and $env[$varName].Length -gt 0
}

# Check each provider
function Check-Provider {
    param([string]$pname, [string]$ptype, [string]$pbase_url, [string]$papi_key_var, [array]$pmodels)

    $hasKey = Has-Key -varName $papi_key_var
    $isLocal = $ptype -eq 'ollama'

    # Build line 1: provider name
    $line1 = $pname + ":"

    # Build line 2+: details
    $details = @()
    if ($isLocal) {
        $details += "  Tipo: Local (Ollama)"
        $details += "  Base URL: $pbase_url"
        $details += "  Modelos: $($pmodels -join ', ')"
        $details += "  Estado: $(if (Test-Connection localhost -Quiet -Count 1) { 'Activo' } else { 'Requerir Ollama instalado' })"
    } elseif ($hasKey) {
        $details += "  Tipo: Cloud (API Key configurada)"
        $details += "  Base URL: $pbase_url"
        $details += "  Modelos: $($pmodels -join ', ')"
        $keyStatus = if ($hasKey) { 'Configurada' } else { 'FALTA' }
        $details += "  API Key: $papi_key_var $keyStatus"
    } else {
        $details += "  Tipo: Cloud (API Key requerida)"
        $details += "  Base URL: $pbase_url"
        $details += "  Modelos: $($pmodels -join ', ')"
        $keyStatus = if ($hasKey) { 'Configurada' } else { 'FALTA - configure para usar' }
        $details += "  API Key: $papi_key_var $keyStatus"
    }

    # Output with ForegroundColor
    Write-Host $line1 -ForegroundColor White
    foreach ($d in $details) {
        if ($d -startsWith "  Tipo:") {
            Write-Host $d -ForegroundColor Gray
        } elseif ($d -startsWith "  API Key:") {
            $keyPart = $d -replace "^  API Key: ", ""
            $isGreen = $keyPart -contains "Configurada"
            Write-Host $d -ForegroundColor $(if ($isGreen) { 'Green' } else { 'Red' })
        } else {
            Write-Host $d -ForegroundColor Gray
        }
    }
    Write-Host ""
}

# Check configured providers
if ($providersYaml -match 'deepseek:') {
    Check-Provider "DeepSeek" "openai-compatible" "https://api.deepseek.com/v1" "DEEPSEEK_API_KEY" @("deepseek-chat", "deepseek-reasoner")
}

if ($providersYaml -match 'qwen:') {
    Check-Provider "Qwen Code" "openai-compatible" "https://dashscope.aliyuncs.com/compatible-mode/v1" "DASHSCOPE_API_KEY" @("qwen3-coder-plus", "qwen2.5-coder")
}

if ($providersYaml -match 'anthropic:') {
    Check-Provider "Anthropic" "anthropic" "" "ANTHROPIC_API_KEY" @("claude-sonnet-latest", "claude-opus-latest")
}

if ($providersYaml -match 'openai:') {
    Check-Provider "OpenAI" "openai-compatible" "https://api.openai.com/v1" "OPENAI_API_KEY" @("gpt-5", "gpt-4o", "gpt-4")
}

if ($providersYaml -match 'ollama_local:') {
    $ollamaLocal = @("qwen3.5:4b", "gemma4:12b")
    Check-Provider "Ollama Local" "ollama" "http://localhost:11434" $null $ollamaLocal
}

# Summary de qué perfiles están disponibles según credenciales
Write-Host "--- Perfiles disponibles según credenciales ---" -ForegroundColor Cyan

$hasDeepseek = Has-Key -varName "DEEPSEEK_API_KEY"
$hasQwen = Has-Key -varName "DASHSCOPE_API_KEY"
$hasAnthropic = Has-Key -varName "ANTHROPIC_API_KEY"
$hasOpenAI = Has-Key -varName "OPENAI_API_KEY"

# Check if Ollama is available (just check if config exists, don't require actual server)
$ollamaConfig = Get-Content -Path "$root\.omnicode\providers.yaml" -Raw
$hasOllamaConfig = $ollamaConfig -match 'ollama_local'

Write-Host "✓ local_ollama: Siempre disponible (modelos locales)" -ForegroundColor Green
$lowCostAvailable = $hasDeepseek -or $hasQwen -or $hasAnthropic -or $hasOpenAI
$lowCostText = if ($lowCostAvailable) { 'Algún provider disponible' } else { 'Ningún provider configurado' }
Write-Host "✓ low_cost: $lowCostText" -ForegroundColor $(if ($lowCostAvailable) { 'Green' } else { 'Red' })
Write-Host "✓ deepseek_free: $hasDeepseek" -ForegroundColor $(if ($hasDeepseek) { 'Green' } else { 'Red' })
Write-Host "✓ qwen_free: $hasQwen" -ForegroundColor $(if ($hasQwen) { 'Green' } else { 'Red' })
Write-Host "✓ anthropic_claude_free: $hasAnthropic" -ForegroundColor $(if ($hasAnthropic) { 'Green' } else { 'Red' })
Write-Host "✓ openai_balanced: $hasOpenAI" -ForegroundColor $(if ($hasOpenAI) { 'Green' } else { 'Red' })

Write-Host ""
Write-Host "Recomendación: Use 'omni route --task <task> --profile low_cost' cuando tenga algún provider configurado."
Write-Host "Use 'omni route --task <task> --profile local_ollama' para trabajar completamente gratis con Ollama local."