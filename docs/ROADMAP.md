# Roadmap

## Fase 0 — Base (hecha en este repo)
- [x] Estructura del repo único
- [x] AGENTS/CLAUDE + config OpenCode
- [x] Router de modelos (DeepSeek/Qwen/Anthropic/OpenAI/Ollama)
- [x] Workflows (plan/build/review/debug)
- [x] Mapa de fusión

## Fase 1 — Usable en el día a día
- [x] Perfiles de modelo listos (balanced/max_quality/low_cost/local_ollama)
- [x] Skills base: test-runner, git-commit, pr-review, migrate, unified-debug, unified-review
- [x] Doctor (`npm run doctor`) + smoke tests (`npm test`)
- [x] Guía MCP (`docs/MCP.md`)
- [x] MCP base conectado en `opencode.json` (filesystem + git, safe defaults)
- [ ] Probar agentes en un proyecto real (usar `./scripts/omnicode.ps1`)
- [ ] Ajustar routing con métricas reales de costo/calidad

## Fase 2 — Paridad “Qwen Code style”
- [x] Base headless (script CI: `scripts/ci/headless-review.ps1`)
- [x] Memoria de proyecto persistente (`memory/`) + decisiones (`decisions/`)
- [ ] Daemon + Web UI (vía `qwen serve` / adapter)
- [ ] SDK TS/Python mínimo

## Fase 3 — “Increíble”
- [ ] Arena (misma tarea, N modelos, elegir ganador)
- [ ] Agent teams (planner/coder/tester/reviewer en paralelo)
- [ ] Eval harness automático (tests + lint + benchmark)
- [ ] Policy engine de seguridad (comandos sensibles)
