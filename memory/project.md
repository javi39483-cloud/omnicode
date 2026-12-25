# Memoria de proyecto (OmniCode)

## Estado actual
- Repo: `omnicode` (harness unificado OpenCode+Qwen Code+Claude Code+DeepSeek/Qwen).
- Motores detectados: OpenCode y Qwen Code instalados.
- Upstreams locales: `upstreams/opencode`, `upstreams/qwen-code`.
- Perfil local disponible: `local_ollama` (qwen3.5:4b, gemma4:12b).

## Decisiones
- No fusionar código fuente upstream por copia; integrar por config/bridge/adapters.
- Fuente de verdad: `omnicode.config.json` / `AGENTS.md` / `.omnicode/model-profiles.yaml`.
- Verificación mínima: `npm test` (smoke) antes de dar por listo un cambio.

## Próximo foco
- Probar en proyecto real.
- Conectar MCP según necesidad.
- Portar features desde upstreams por prioridad (`docs/PORTING.md`).