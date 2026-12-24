# CLAUDE.md (compat OmniCode)

Este proyecto usa instrucciones unificadas. Fuente principal: `AGENTS.md`.

## Resumen operativo
- Trabaja en pasos pequeños y verificables.
- Lee el código antes de cambiarlo.
- No toques archivos no relacionados.
- Antes de terminar: ejecuta verificación relevante y reporta evidencia.
- Para tareas complejas: planifica, investiga, implementa, revisa.

## Comandos útiles
- Bootstrap: `powershell -ExecutionPolicy Bypass -File ./scripts/bootstrap.ps1`
- Ver estructura: `git status` / `ls`

## Seguridad
- Nunca imprimas secretos/tokens.
- Pide confirmación antes de acciones destructivas (borrar, reset duro, push forzado).
