# Fusion Map (qué tomamos de cada uno)

## OpenCode (anomalyco/opencode) — BASE OPERATIVA
- Agentes `build` / `plan` / subagentes.
- Permisos por herramienta (allow/ask/deny).
- MCP, LSP, configuración por proyecto (`opencode.json`).
- CLI/TUI y mentalidad terminal-first.
**Uso en OmniCode:** `opencode.json`, roles, permisos, estructura.

## Claude Code (anthropics/claude-code) — DISCIPLINA DE INGENIERÍA
- Flujo de trabajo claro (entender -> cambiar -> verificar -> comunicar).
- PR/review/git hygiene, feedback de seguridad.
- Integración mental con reglas del repo (AGENTS/CLAUDE).
**Uso en OmniCode:** `AGENTS.md`, `CLAUDE.md`, workflow de review/PR, checklists.

## Qwen Code (QwenLM/qwen-code) — ESCALA Y SUPERFICIES
- SubAgents, memory, skills, headless, SDK, daemon/web, canales.
- Multi-proveedor/protocolo (OpenAI/Anthropic/Gemini/Qwen/local).
- Capacidades de orquestación (teams/arena/workflows) como roadmap.
**Uso en OmniCode:** diseño modular, `skills/`, roadmap multi-superficie, routing multi-proveedor.

## DeepSeek Coder (deepseek-ai/DeepSeek-Coder) — MOTOR DE CÓDIGO
- Fortaleza en tareas de código y fill-in-the-middle.
- Perfil costo/beneficio alto para coding.
**Uso en OmniCode:** slots `coding_strong`/`fim` y perfiles DeepSeek en router.

## OpenAI Harmony (openai/harmony) — FORMATO
- Render/estructura de respuesta para modelos tipo gpt-oss.
**Uso en OmniCode:** bandera de compatibilidad en providers (para integrar cuando se use ese stack).

## Límites (honestidad técnica)
- No se fusionan binarios/código interno propietario.
- No se copian repos enteros; se integra por configuración, adapters y reimplementación de ideas.
- Respetar licencias y marcas.
