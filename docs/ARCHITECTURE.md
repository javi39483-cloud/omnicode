# Arquitectura OmniCode

## Objetivo
Un solo repo que orquesta agentes de código con lo mejor de OpenCode, Claude Code, Qwen Code y DeepSeek (modelos) + compat Harmony.

## Capas

```mermaid
flowchart TD
  U[Usuario] --> CLI[CLI/TUI OpenCode-compatible]
  CLI --> ORCH[Orchestrator]
  ORCH --> PLAN[Agent: plan]
  ORCH --> BUILD[Agent: build]
  ORCH --> REVIEW[Agent: review]
  ORCH --> RESEARCH[Agent: research]
  ORCH --> ROUTER[Model Router]
  ROUTER --> DS[DeepSeek]
  ROUTER --> QW[Qwen]
  ROUTER --> CL[Claude/Anthropic]
  ROUTER --> OA[OpenAI-compatible/Harmony]
  ROUTER --> OL[Ollama local]
  ORCH --> TOOLS[Tools: fs/git/bash/web/MCP/LSP]
  ORCH --> MEM[Memory/Skills/Workflows]
```

## Principios
- **Local-first / terminal-first** (OpenCode).
- **Permisos explícitos** (OpenCode).
- **Evidencia antes de afirmar** (Claude Code / review).
- **Multi-superficie y extensible** (Qwen Code).
- **Model routing por tarea** (DeepSeek/Qwen/caro-barato).

## Componentes
- `opencode.json`: agentes, permisos, MCP.
- `.omnicode/model-profiles.yaml`: ruteo por tarea.
- `.omnicode/providers.example.yaml`: proveedores.
- `workflows/`: plan/build/review/debug.
- `agents/`: roles.
- `skills/`: skills locales reutilizables.
- `docs/`: decisiones y mapa de fusión.
