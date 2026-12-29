param(
  [Parameter(Position=0)]
  [string]$Command = "start",
  [Parameter(ValueFromRemainingArguments=$true)]
  [string[]]$Rest
)

$root = Split-Path -Parent $PSScriptRoot
$cwd = (Get-Location).Path

switch ($Command) {
  "start" {
    # Menú interactivo: elegir OpenCode/Claude/Qwen + panel de estado OmniCode
    node "$root\core\src\menu.mjs" @Rest
  }
  "open"  {
    node "$root\core\src\menu.mjs" @Rest
  }
  "menu"  {
    node "$root\core\src\menu.mjs" @Rest
  }
  "ui"    {
    & (Join-Path $PSScriptRoot "omni-ui.ps1") @Rest
  }
  "env"   {
    & (Join-Path $PSScriptRoot "omni-ui.ps1") @Rest
  }
  "o"     { 
    Write-Host "OmniCode -> motor OpenCode ($cwd)" -ForegroundColor Cyan
    & "$root\scripts\omnicode.ps1" -Engine opencode -Path $cwd @Rest
  }
  "q"     { 
    Write-Host "OmniCode -> motor Qwen Code ($cwd)" -ForegroundColor Cyan
    & "$root\scripts\omnicode.ps1" -Engine qwen-code -Path $cwd @Rest
  }
  "c"     {
    Write-Host "OmniCode -> motor Claude Code ($cwd)" -ForegroundColor Cyan
    & (Join-Path $PSScriptRoot "claude-preflight.ps1")
    & "$root\scripts\omnicode.ps1" -Engine claude -Path $cwd @Rest
  }
  "claude" {
    Write-Host "OmniCode -> motor Claude Code ($cwd)" -ForegroundColor Cyan
    & (Join-Path $PSScriptRoot "claude-preflight.ps1")
    & "$root\scripts\omnicode.ps1" -Engine claude -Path $cwd @Rest
  }
  "sync"  {
    # Lleva el pack unificado (AGENTS/CLAUDE/MCP/commands/skills) al proyecto actual
    $p = if ($Rest.Count -gt 0 -and (Test-Path $Rest[0])) { (Resolve-Path $Rest[0]).Path } else { $cwd }
    node "$root\core\src\sync.mjs" --path $p
  }
  "switch" {
    # omni switch c|o|q  -> sincroniza el proyecto y abre el motor elegido
    $eng = if ($Rest.Count -gt 0) { $Rest[0] } else { "" }
    $rest2 = @(); if ($Rest.Count -gt 1) { $rest2 = $Rest[1..($Rest.Count-1)] }
    node "$root\core\src\sync.mjs" --path $cwd
    switch ($eng) {
      "o"     { Write-Host "OmniCode switch -> OpenCode ($cwd)" -ForegroundColor Cyan; & "$root\scripts\omnicode.ps1" -Engine opencode -Path $cwd @rest2 }
      "c"     { Write-Host "OmniCode switch -> Claude Code ($cwd)" -ForegroundColor Cyan; & (Join-Path $PSScriptRoot "claude-preflight.ps1"); & "$root\scripts\omnicode.ps1" -Engine claude -Path $cwd @rest2 }
      "q"     { Write-Host "OmniCode switch -> Qwen Code ($cwd)" -ForegroundColor Cyan; & "$root\scripts\omnicode.ps1" -Engine qwen-code -Path $cwd @rest2 }
      default { Write-Host "Uso: omni switch o|c|q" -ForegroundColor Yellow }
    }
  }
  "doctor" { node "$root\core\src\doctor.mjs" @Rest }
  "route" { node "$root\core\src\router.mjs" @Rest }
  "test"  { node "$root\tests\smoke.mjs" @Rest }
  "bridge" { node "$root\core\src\bridge.mjs" @Rest }
  "help"  {
    Write-Host "omni [comando]"
    Write-Host "  omni            -> menú interactivo (elegir motor + estado)"
    Write-Host "  omni o          -> fuerza OpenCode (sin menú)"
    Write-Host "  omni c          -> fuerza Claude Code (sin menú)"
    Write-Host "  omni q          -> fuerza Qwen Code (sin menú)"
    Write-Host "  omni doctor     -> chequeo"
    Write-Host "  omni doctor --strict -> gate (exit 1 si hay problems)"
    Write-Host "  omni route ...       -> recomendacion consciente de keys (DEEPSEEK/DASHSCOPE/ANTHROPIC/OPENAI/Ollama)"
    Write-Host "  omni route --task coding_deep --profile local_ollama"
    Write-Host "  omni sync [dir] -> lleva AGENTS/CLAUDE/MCP/commands/skills al proyecto"
    Write-Host "  omni switch o|c|q -> sincroniza proyecto y abre ese motor"
    Write-Host "  omni ui         -> abre OmniCode en ventana dedicada (entorno visual)"
    Write-Host "  omni test       -> smoke tests"
  }
  default {
    # ruta -> sincroniza y abre el menú en esa carpeta
    $p = if (Test-Path $Command) { (Resolve-Path $Command).Path } else { $cwd }
    Set-Location $p
    node "$root\core\src\menu.mjs" @Rest
  }
}
