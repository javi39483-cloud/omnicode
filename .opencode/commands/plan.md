---
name: plan
description: Analiza alcance, riesgos y pasos (read-only) antes de cambiar código.
---

# /plan

Objetivo: producir un plan ejecutable sin editar código.

## Instrucciones
1. Lee `AGENTS.md` y el contexto relevante.
2. Identifica archivos a tocar y riesgos.
3. Propón 3-7 pasos con verificación por paso.
4. Recomienda perfil de modelo con `node core/src/router.mjs --task plan_review`.

Salida: plan + riesgos + verificación. No hagas edits.