# Headless review helper (CI/local) - usa el motor disponible
param(
  [string]$Prompt = "Revisa el diff actual y lista bugs/regresiones/tests faltantes."
)
$ErrorActionPreference = "Stop"
if (Get-Command qwen -ErrorAction SilentlyContinue) {
  qwen -p $Prompt
  exit $LASTEXITCODE
}
if (Get-Command opencode -ErrorAction SilentlyContinue) {
  # OpenCode headless mode depends on version; fallback to printing the command.
  Write-Output "opencode instalado. Ejecuta: opencode . y usa /review"
  exit 0
}
Write-Error "No hay motor instalado (qwen/opencode)."
