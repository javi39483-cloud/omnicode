# Adapter: Qwen Code

## Rol
Motor alterno / capa de capacidades extendidas (multi-superficie).

## Qué aporta
- Terminal + Web UI (`qwen serve`) + Desktop + IDE
- SDK (TS/Python/Java), headless CI
- Canales (Telegram/Discord/etc.)
- SubAgentes, memoria, skills, workflows, arena/teams (según versión)

## Mapeo OmniCode -> Qwen Code
- `AGENTS.md` -> instrucciones de proyecto
- `.omnicode/model-profiles.yaml` -> política de routing (aplicar en settings/provider)
- `workflows/*` -> prompts/playbooks reutilizables
- `agents/*` -> roles para subagentes

## Uso
```powershell
./scripts/omnicode.ps1 -Engine qwen-code
# o si está instalado:
qwen
```

## Nota
Qwen Code y OpenCode comparten el concepto de agente CLI; OmniCode los unifica con una sola config/routing y playbooks comunes.
