# OmniCode

**OmniCode** es **un solo repo que mezcla (fusiona) OpenCode + Qwen Code** como motores, y suma la disciplina de Claude Code + modelos DeepSeek/Qwen.

- **OpenCode** (anomalyco/opencode): runtime principal (CLI/TUI, agentes `build/plan`, permisos, MCP/LSP).
- **Qwen Code** (QwenLM/qwen-code): runtime alterno y fuente de capacidades (web/desktop/SDK/canales/memoria/subagentes).
- **Claude Code** (anthropics/claude-code): disciplina de workflows git/PR, convenciones (AGENTS/CLAUDE), revisión.
- **DeepSeek** (deepseek-ai/DeepSeek-Coder + modelos DeepSeek): perfiles de modelo coding/reasoning/FIM.
- **OpenAI Harmony** (openai/harmony): compat de formato de respuesta para modelos tipo gpt-oss/harmony.

> Este repo es un **harness/framework de unificación** (no copia el código interno de esos proyectos). Respeta licencias y marcas: no es afiliado a OpenCode, Anthropic, Qwen ni DeepSeek.

## Qué incluye (best-of)

- **Agentes**: `build`, `plan`, `review`, `debug`, `research`, `orchestrator` (roles claros, permisos mínimos).
- **Routing de modelos por tarea**: plan/review (razonamiento fuerte) vs edit/quickfix (rápido/barato) vs coding profundo (code model).
- **Perfiles de proveedores**: DeepSeek, Qwen, Anthropic, OpenAI-compatible, Ollama/local.
- **Skills/workflows**: TDD, debug sistemático, review, PR, investigación antes de codear.
- **Compat de instrucciones**: `AGENTS.md` + `CLAUDE.md` + `opencode.json`.
- **Memoria y contexto**: reglas de proyecto, decisiones, playbooks.
- **Roadmap multi-superficie**: CLI primero, luego daemon/web/SDK/canales (estilo Qwen Code).

## Estructura

```text
omnicode/
  omnicode.config.yaml      # CONFIG UNIFICADA (mezcla ambos motores)
  opencode.json             # config nativa OpenCode (agentes/permisos/MCP)
  AGENTS.md / CLAUDE.md     # instrucciones unificadas
  .omnicode/
    model-profiles.yaml     # routing por tarea (DeepSeek/Qwen/Claude/Ollama)
    providers.example.yaml  # plantillas de proveedores
    prompts/                # prompt fusionado
  adapters/
    opencode/adapter.md     # mapeo OmniCode -> OpenCode
    qwen-code/adapter.md    # mapeo OmniCode -> Qwen Code
  agents/                   # roles (reviewer/researcher)
  workflows/                # plan/build/review/debug
  scripts/
    omnicode.ps1            # LAUNCHER UNIFICADO (auto/opencode/qwen-code)
    sync-upstreams.ps1      # clona upstreams OpenCode+Qwen Code (referencia)
    bootstrap.ps1
  docs/
```

## Inicio rápido (Windows / PowerShell)

```powershell
cd "C:\Users\Compras Publicas\omnicode"
./scripts/bootstrap.ps1
npm run doctor                    # estado de motores/keys/upstreams
npm test                          # smoke tests
omni                              # MENÚ interactivo (elegir motor + panel de estado)
```

**Menú OmniCode (`omni`):** al abrir muestra un panel de estado (motores, auth de Claude, perfil de consumo, problemas) y un selector con flechas/números para elegir entre **OpenCode / Claude Code / Qwen Code**, además de sync, route, doctor, tests y cambio de perfil — sin salir de la terminal.

```powershell
omni o | omni c | omni q         # motor directo, sin menú
omni switch o|c|q                # sincroniza el proyecto y abre ese motor
omni sync [dir]                  # lleva el pack al proyecto actual
# Upstreams (referencia para porting): ./scripts/sync-upstreams.ps1
```

**Local (sin API keys):** perfil `local_ollama` en `.omnicode/model-profiles.yaml` (detectado: `qwen3.5:4b`, `gemma4:12b`).

## Bajo consumo por defecto

El perfil por defecto es `local_ollama`: todo rutea a modelos **locales de Ollama** (sin costo por token de API).

```powershell
omni                      # menú interactivo (selector de motor + estado)
omni o | omni c | omni q  # motor directo
omni route                # ver qué modelo recomienda por tarea (usa local_ollama por defecto)
omni doctor               # chequeo
omni sync                 # pack AGENTS/CLAUDE/MCP/commands/skills al proyecto
omni test                 # smoke tests
```

Para cambiar el perfil edita `default:` en `.omnicode/model-profiles.yaml`:
- `local_ollama` → modelos locales, consumo ~0 en API (default)
- `low_cost` → APIs baratas (DeepSeek chat, Qwen fast)
- `balanced` → mezcla calidad/costo
- `max_quality` → modelos fuertes (más caro, solo para plan/review complejo)

## Doctor gate, fallback y consumo

```powershell
omni doctor --strict        # gate: exit 1 si hay problems (keys incoherentes con el perfil activo, drift, etc.)
node core/src/doctor.mjs --strict  # equivalente sin omni en PATH
node core/src/sync.mjs --path . --check --json  # drift del pack (exit 1 si hay)
node core/src/sync.mjs --path . --overwrite     # repara copias derivadas desde la fuente única (raíz del repo)
```

- Claude sin sesión no es un error: el doctor lo reporta con el fallback disponible (OpenCode/Qwen) y el agente nunca ejecuta `/login`. Para autenticar: `omni c` y dentro `/login` (una vez, lo hace el usuario).
- Presupuesto automático en `.omnicode/model-profiles.yaml` (`auto.max_seconds_per_task`, `auto.max_engine_attempts`): el menú cancela el motor al superar el tiempo y deja de probar motores al superar los intentos, con aviso visible.
- `omni route` recomienda el primer provider con key presente (o Ollama local); aliases aceptados: `plan`, `review`, `coding`, `quick`, `fim`.

## Filosofía de fusión

| Fuente | Lo que se tomó | Cómo se aplica aquí |
|---|---|---|
| OpenCode | build/plan, permisos, MCP, terminal-first | `opencode.json`, agentes, flujos |
| Claude Code | disciplina de ingeniería, PR/review/git, claridad | `workflows/`, `AGENTS.md`, checklists |
| Qwen Code | subagentes/memoria/skills/multi-superficie | `skills/`, `docs/ROADMAP.md`, diseño modular |
| DeepSeek Coder | enfoque code-model/FIM/eficiencia | perfiles DeepSeek + routing coding |
| OpenAI Harmony | formato de respuesta | adapter/nota en providers |

## Licencia

MIT para el contenido original de este repo (ver `LICENSE`). Los proyectos referenciados mantienen sus propias licencias.
