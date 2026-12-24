# OmniCode

**OmniCode** es un repo único que fusiona lo mejor de:

- **OpenCode** (anomalyco/opencode): agentes `build/plan`, permisos, MCP/LSP, flujo terminal-first.
- **Claude Code** (anthropics/claude-code): disciplina de workflows git/PR, convenciones de instrucciones (AGENTS/CLAUDE), enfoque de seguridad y ergonomía de comandos.
- **Qwen Code** (QwenLM/qwen-code): multi-interfaz (CLI/web/IDE/SDK), subagentes/skills/memoria, orquestación avanzada.
- **DeepSeek** (deepseek-ai/DeepSeek-Coder + modelos DeepSeek): perfiles de modelo orientados a código (reasoning/coding/económico) y soporte FIM.
- **OpenAI Harmony** (openai/harmony): compatibilidad de formato de respuesta para modelos tipo gpt-oss/harmony.

> Este repo es un **harness/framework de configuración + orquestación** (no un fork copiado de esos proyectos). Respeta licencias y marcas: no es afiliado a OpenCode, Anthropic, Qwen ni DeepSeek.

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
  README.md
  AGENTS.md
  CLAUDE.md
  opencode.json            # config OpenCode (agentes, permisos, MCP)
  .omnicode/
    model-profiles.yaml    # routing por tarea
    providers.example.yaml # plantillas de proveedores
    prompts/               # prompts base fusionados
  agents/                  # definiciones de agentes
  skills/                  # skills locales del proyecto
  workflows/               # playbooks (plan/build/review/debug/pr)
  docs/
    ARCHITECTURE.md
    FUSION-MAP.md
    ROADMAP.md
  scripts/
    bootstrap.ps1
```

## Inicio rápido (Windows / PowerShell)

```powershell
cd "C:\Users\Compras Publicas\omnicode"
./scripts/bootstrap.ps1
# Luego abre este directorio con OpenCode y usa los agentes/workflows.
```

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
