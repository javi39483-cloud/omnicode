# Arquitectura OmniCode

## Objetivo
Un solo repo que **mezcla OpenCode + Qwen Code** (dos motores, una sola interfaz/config) y suma disciplina Claude Code + modelos DeepSeek/Qwen.

## Capas

```mermaid
flowchart TD
  U[Usuario] --> L[Launcher unificado: scripts/omnicode.ps1]
  L --> OC[Motor A: OpenCode]
  L --> QC[Motor B: Qwen Code]
  OC --> CORE[Core OmniCode: config + routing + workflows]
  QC --> CORE
  CORE --> PLAN[Agent: plan]
  CORE --> BUILD[Agent: build]
  CORE --> REVIEW[Agent: review]
  CORE --> RESEARCH[Agent: research]
  CORE --> ROUTER[Model Router]
  ROUTER --> DS[DeepSeek]
  ROUTER --> QW[Qwen]
  ROUTER --> CL[Claude/Anthropic]
  ROUTER --> OA[OpenAI-compatible/Harmony]
  ROUTER --> OL[Ollama local]
  CORE --> TOOLS[Tools: fs/git/bash/web/MCP/LSP]
  CORE --> MEM[Memory/Skills/Workflows]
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
