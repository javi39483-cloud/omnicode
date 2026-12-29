#!/usr/bin/env powershell
<#
.SYNOPSIS
Claude session preflight check - validates Claude Code authentication and session state.

.USAGE
  powershell -ExecutionPolicy Bypass -File .\scripts\claude-preflight.ps1

.REQUIRES
  - ANTHROPIC_API_KEY environment variable OR
  - Claude Code CLI login via `claude auth status`
#>

param(
    [switch]$Verbose
)

Write-Host "=== OmniCode: Claude Session Preflight ===" -ForegroundColor Cyan

# Check 1: API Key
$hasApiKey = $env:ANTHROPIC_API_KEY -ne $null -and $env:ANTHROPIC_API_KEY.Length -gt 0

# Check 2: Claude CLI login
$claudeLoggedIn = $false
$authMethod = 'none'

try {
    $result = & claude auth status
    if ($result -and $result.loggedIn) {
        $claudeLoggedIn = $true
        $authMethod = ($result.authMethod -or 'none')
    }
} catch {
    # Claude CLI not available or not logged in
}

# Check 3: Summary
Write-Host "" -ForegroundColor Cyan
if ($hasApiKey) {
    Write-Host "ANTHROPIC_API_KEY está configurada" -ForegroundColor Green
} elseif ($claudeLoggedIn) {
    Write-Host "Claude CLI está logged in (via $authMethod)" -ForegroundColor Green
} else {
    Write-Host "No hay credenciales de Claude configuradas"
    Write-Host "Establece ANTHROPIC_API_KEY o ejecuta: claude auth login"
    exit 1
}

# Check 4: Environment consistency
Write-Host "" -ForegroundColor Cyan
Write-Host "Configuración de model routing:" -ForegroundColor Cyan

$providersYaml = Get-Content -Path ".\.omnicode\providers.yaml" -Raw
if ($providersYaml -match 'openai:') {
    Write-Host "Provider OpenAI configurado en .omnicode/providers.yaml" -ForegroundColor Green
} else {
    Write-Host "Provider OpenAI no configurado en .omnicode/providers.yaml" -ForegroundColor Yellow
}

$modelProfiles = Get-Content -Path ".\.omnicode\model-profiles.yaml" -Raw
if ($modelProfiles -match 'openai_balanced') {
    Write-Host "Perfil openai_balanced disponible en .omnicode/model-profiles.yaml" -ForegroundColor Green
} else {
    Write-Host "Perfil openai_balanced no encontrado" -ForegroundColor Yellow
}

Write-Host ""
Write-Host "Preflight completado exitosamente." -ForegroundColor Green