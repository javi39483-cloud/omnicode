param(
  [Parameter(Position=0)]
  [string]$Command = "start",
  [Parameter(ValueFromRemainingArguments=$true)]
  [string[]]$Rest
)

$root = Split-Path -Parent $PSScriptRoot
Set-Location $root

switch ($Command) {
  "start" { & "$root\scripts\omnicode.ps1" -Engine auto @Rest }
  "open"  { & "$root\scripts\omnicode.ps1" -Engine auto @Rest }
  "o"     { & "$root\scripts\omnicode.ps1" -Engine opencode @Rest }
  "q"     { & "$root\scripts\omnicode.ps1" -Engine qwen-code @Rest }
  "doctor" { node "$root\core\src\doctor.mjs" @Rest }
  "route" { node "$root\core\src\router.mjs" @Rest }
  "test"  { node "$root\tests\smoke.mjs" @Rest }
  "bridge" { node "$root\core\src\bridge.mjs" @Rest }
  "help"  {
    Write-Host "omni [comando]"
    Write-Host "  omni            -> abre OmniCode (auto: OpenCode/Qwen)"
    Write-Host "  omni o          -> fuerza OpenCode"
    Write-Host "  omni q          -> fuerza Qwen Code"
    Write-Host "  omni doctor     -> chequeo"
    Write-Host "  omni route --task coding_deep --profile local_ollama"
    Write-Host "  omni test       -> smoke tests"
  }
  default {
    # if user passed a path or flags, treat as start
    & "$root\scripts\omnicode.ps1" -Engine auto -Path $Command @Rest
  }
}
