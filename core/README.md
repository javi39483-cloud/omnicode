# Core (unificación)

Esta carpeta define la capa de unificación entre **OpenCode** y **Qwen Code**.

- **Fuente de verdad de config**: `../omnicode.config.yaml`
- **Runtime A (principal)**: OpenCode (`../opencode.json` + `../adapters/opencode/`)
- **Runtime B (alterno/features)**: Qwen Code (`../adapters/qwen-code/`)
- **Común a ambos**: `../AGENTS.md`, `../.omnicode/`, `../workflows/`, `../agents/`

## Piezas reales
- `bridge-map.yaml`: mapeo de conceptos OpenCode <-> Qwen Code -> OmniCode.
- `src/router.mjs`: router de modelos por tarea (lee `.omnicode/model-profiles.yaml`).

## Uso del router
```powershell
node core/src/router.mjs --list
node core/src/router.mjs --task plan_review
node core/src/router.mjs --task coding_deep --profile max_quality
node core/src/router.mjs --task quick_edit --profile low_cost
```

## Estrategia de "mezcla" real
1. Una sola config/routing/workflows (este repo).
2. Launcher único (`scripts/omnicode.ps1`) que elige motor.
3. Upstreams sincronizados (`scripts/sync-upstreams.ps1`) para portar features.
4. Portar por adapters (no copiar a ciegas): cada feature queda mapeada en `docs/FUSION-MAP.md`.
