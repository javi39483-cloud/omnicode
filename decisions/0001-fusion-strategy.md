# 0001 - Estrategia de fusión

Fecha: 2026-12-25
Estado: aceptada

## Contexto
Se pidió mezclar OpenCode, Claude Code, DeepSeek (Harmony) y Qwen Code en un solo repo.

## Decisión
- Crear un **harness unificado** (config + router + bridge + comandos/skills/workflows) en vez de merge de codebases.
- Usar **OpenCode** y **Qwen Code** como motores ejecutables (launcher único).
- Usar **Claude Code** como referencia de disciplina de workflows/review.
- Usar **DeepSeek/Qwen/Ollama** como proveedores/modelos ruteados por tarea.

## Consecuencias
- Rápido, legal y mantenible.
- El porting de features se hace por adapters con smoke tests.
- Upstreams se clonan localmente como referencia, no se commitean.