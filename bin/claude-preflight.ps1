# OmniCode pre-flight para Claude Code: verifica sesión/API key antes de lanzar.
# No bloquea: solo avisa con instrucciones exactas si falta autenticación.
$auth = $null
try { $auth = claude auth status 2>$null | ConvertFrom-Json } catch { }
$hasKey = [bool]$env:ANTHROPIC_API_KEY

if ($auth -and $auth.loggedIn) { exit 0 }
if ($hasKey) { exit 0 }

Write-Host ""
Write-Host "AVISO OmniCode: Claude Code no tiene sesión ni ANTHROPIC_API_KEY." -ForegroundColor Yellow
Write-Host "No se puede usar Claude sin autenticarte una vez contra Anthropic." -ForegroundColor Yellow
Write-Host "  Opcion 1 (recomendada):  claude   y dentro escribe /login  (una vez, queda guardado)"
Write-Host "  Opcion 2 (sin browser):  export ANTHROPIC_API_KEY=sk-ant-...  (si tienes API key)"
Write-Host "  Opcion 3 (proxy):        export ANTHROPIC_BASE_URL=... ANTHROPIC_AUTH_TOKEN=..."
Write-Host "Si ya iniciaste sesión en otra terminal/profile, revisa CLAUDE_CONFIG_DIR."
Write-Host ""
exit 0
