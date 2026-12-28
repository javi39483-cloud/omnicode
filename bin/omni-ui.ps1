param([string[]]$ArgList)
# Abre OmniCode en una ventana/entorno dedicado (separado del terminal común)
$root = Split-Path -Parent $PSScriptRoot
$menu = Join-Path $root "core\src\menu.mjs"
$cmd = "node `"$menu`""
if (Get-Command wt -ErrorAction SilentlyContinue) {
  Start-Process wt -ArgumentList @('-w','0','nt','--title','OmniCode','--','powershell','-NoExit','-Command',$cmd)
} else {
  Start-Process powershell -ArgumentList @('-NoExit','-Command',"& { $cmd }")
}
