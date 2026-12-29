# OmniCode pre-flight para Claude Code: verifica sesión/API key antes de lanzar.
# No bloquea (salvo -Strict): informa el estado real y el fallback. El agente
# NUNCA ejecuta /login: eso lo hace el usuario dentro de Claude (omni c).
param([switch]$Strict)
$auth = $null
try { $auth = claude auth status 2>$null | ConvertFrom-Json } catch { }
$hasKey = [bool]$env:ANTHROPIC_API_KEY
$loggedIn = [bool](($auth -and $auth.loggedIn) -or $hasKey)
$via = 'unknown'
if ($hasKey) { $via = 'ANTHROPIC_API_KEY' } elseif ($auth -and $auth.authMethod) { $via = $auth.authMethod }
Write-Host "Claude auth: loggedIn=$loggedIn via=$via"
if ($loggedIn) { exit 0 }

Write-Host ""
Write-Host "AVISO OmniCode: Claude Code no tiene sesión ni ANTHROPIC_API_KEY." -ForegroundColor Yellow
Write-Host "  Opcion 1 (recomendada):  omni c  y dentro escribe /login  (una vez, queda guardado; lo haces vos, no el agente)"
Write-Host '  Opcion 2 (sin browser):  $env:ANTHROPIC_API_KEY="..."  en tu PowerShell (si tienes API key; nunca la pegues en el chat)'
Write-Host '  Opcion 3 (proxy):        $env:ANTHROPIC_BASE_URL="..." $env:ANTHROPIC_AUTH_TOKEN="..."'
Write-Host "Si ya iniciaste sesión en otra terminal/profile, revisa CLAUDE_CONFIG_DIR."
Write-Host "  Fallback: en el menu (omni) se salta Claude y se usa OpenCode (omni o) o Qwen (omni q)."
Write-Host ""
if ($Strict) { exit 2 }
exit 0
