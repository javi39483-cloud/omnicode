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
    Write-Host "OmniCode (fusion OpenCode+Qwen Code+DeepSeek) -> $cwd" -ForegroundColor Cyan
    & "$root\scripts\omnicode.ps1" -Engine auto -Path $cwd @Rest
  }
  "open"  {
    Write-Host "OmniCode (fusion OpenCode+Qwen Code+DeepSeek) -> $cwd" -ForegroundColor Cyan
    & "$root\scripts\omnicode.ps1" -Engine auto -Path $cwd @Rest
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
    & "$root\scripts\omnicode.ps1" -Engine claude -Path $cwd @Rest
  }
  "claude" {
    Write-Host "OmniCode -> motor Claude Code ($cwd)" -ForegroundColor Cyan
    & "$root\scripts\omnicode.ps1" -Engine claude -Path $cwd @Rest
  }
  "doctor" { node "$root\core\src\doctor.mjs" @Rest }
  "route" { node "$root\core\src\router.mjs" @Rest }
  "test"  { node "$root\tests\smoke.mjs" @Rest }
  "bridge" { node "$root\core\src\bridge.mjs" @Rest }
  "help"  {
    Write-Host "omni [comando]"
    Write-Host "  omni            -> abre OmniCode (auto: OpenCode/Claude/Qwen)"
    Write-Host "  omni o          -> fuerza OpenCode"
    Write-Host "  omni c          -> fuerza Claude Code"
    Write-Host "  omni q          -> fuerza Qwen Code"
    Write-Host "  omni doctor     -> chequeo"
    Write-Host "  omni route --task coding_deep --profile local_ollama"
    Write-Host "  omni test       -> smoke tests"
  }
  default {
    # if user passed a path or flags, treat as start
    $p = if (Test-Path $Command) { (Resolve-Path $Command).Path } else { $cwd }
    Write-Host "OmniCode (fusion OpenCode+Qwen Code+DeepSeek) -> $p" -ForegroundColor Cyan
    & "$root\scripts\omnicode.ps1" -Engine auto -Path $p @Rest
  }
}
