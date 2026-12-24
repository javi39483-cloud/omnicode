# Roadmap

## Fase 0 — Base (hecha en este repo)
- [x] Estructura del repo único
- [x] AGENTS/CLAUDE + config OpenCode
- [x] Router de modelos (DeepSeek/Qwen/Anthropic/OpenAI/Ollama)
- [x] Workflows (plan/build/review/debug)
- [x] Mapa de fusión

## Fase 1 — Usable en el día a día
- [ ] Probar agentes en un proyecto real
- [ ] Añadir skills de: test-runner, git-commit, pr-review, migrate
- [ ] Conectar MCP (git, filesystem, web, db según necesidad)
- [ ] Ajustar perfiles de modelo con métricas de costo/calidad

## Fase 2 — Paridad “Qwen Code style”
- [ ] Modo headless (scripts CI)
- [ ] Daemon + Web UI
- [ ] SDK TS/Python mínimo
- [ ] Memoria de proyecto persistente

## Fase 3 — “Increíble”
- [ ] Arena (misma tarea, N modelos, elegir ganador)
- [ ] Agent teams (planner/coder/tester/reviewer en paralelo)
- [ ] Eval harness automático (tests + lint + benchmark)
- [ ] Policy engine de seguridad (comandos sensibles)
