# Porting plan: OpenCode + Qwen Code -> OmniCode

Objetivo: mezclar capacidades reales de ambos motores en una sola experiencia.

## Regla
- No copiar código sin respetar licencia.
- Portar por **feature** con adapter + test.
- Mantener una sola config (`omnicode.config.yaml`) y un solo launcher.

## Matriz de porting (prioridad)

| Feature | Fuente | Destino OmniCode | Estado |
|---|---|---|---|
| Agentes build/plan + permisos | OpenCode | `opencode.json` / core | hecho (config) |
| TUI/CLI runtime | OpenCode | motor A | integrado (launcher) |
| Web/Desktop/SDK/canales | Qwen Code | motor B / roadmap | integrado (launcher) |
| Subagentes + memoria + skills | Qwen Code | `.omnicode/` + workflows | base hecha |
| Workflows review/debug/PR | Claude Code style | `workflows/` | base hecha |
| Model routing DeepSeek/Qwen/local | DeepSeek+Qwen | `.omnicode/model-profiles.yaml` | hecho |
| Harmony format compat | OpenAI Harmony | providers/harmony | documentado |
| Bridge config unificada -> OpenCode/Qwen | ambos | `core/src/bridge.mjs` + `adapters/*/generated*` | hecho (runnable) |
| Upstreams locales (referencia) | ambos | `upstreams/opencode`, `upstreams/qwen-code` | hecho (shallow clone) |

## Flujo de porting por feature
1. Elegir feature en `upstreams/opencode` o `upstreams/qwen-code`.
2. Documentar comportamiento (entrada/salida/permisos).
3. Implementar adapter en `adapters/<engine>/` o módulo en `core/`.
4. Agregar test/smoke.
5. Actualizar `FUSION-MAP.md` y `omnicode.config.yaml`.

## Cuando terminen de clonar los upstreams
Inspeccionar:
- `upstreams/opencode/packages/` (arquitectura real del agente)
- `upstreams/qwen-code/packages/` (CLI/SDK/web/desktop)
y elegir el primer feature a portar (recomendado: **model router unificado** o **skill loader común**).
