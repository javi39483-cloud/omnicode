---
name: unified-review
description: Revisión de código enfocada en bugs/regresiones/seguridad/tests faltantes (estilo Claude Code, ejecutable en OpenCode/Qwen Code).
---

# Unified Review

## Checklist
- Bugs y casos borde.
- Regresiones de comportamiento.
- Seguridad (secretos, inyección, authz/authn, validación).
- Tests faltantes o insuficientes.
- Cambios no pedidos / riesgo de rollout.

## Formato de salida
- Hallazgos primero, ordenados por severidad (Alta/Media/Baja).
- Para cada hallazgo: archivo, evidencia, impacto, fix sugerido.
- Si no hay hallazgos: decirlo y mencionar riesgos residuales.