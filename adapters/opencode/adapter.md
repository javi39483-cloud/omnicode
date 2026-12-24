# Adapter: OpenCode

## Rol
Motor principal (terminal-first) para OmniCode.

## Qué aporta
- Agentes `build` / `plan` / `general`
- Permisos granulares por tool
- MCP + LSP
- Config por proyecto (`opencode.json`)
- Desktop/TUI

## Mapeo OmniCode -> OpenCode
- `omnicode.config.yaml` -> referencia de routing + upstreams
- `.omnicode/model-profiles.yaml` -> guía de selección de modelo (manual/perfil)
- `opencode.json` -> config nativa OpenCode (agentes/permisos)
- `AGENTS.md` / `CLAUDE.md` -> instrucciones cargadas por entorno
- `workflows/*` -> playbooks operativos

## Uso
```powershell
./scripts/omnicode.ps1 -Engine opencode
# o
opencode .
```
