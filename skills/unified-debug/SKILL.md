---
name: unified-debug
description: Debug sistemático (fusión OpenCode+Claude+Qwen): reproducir, aislar, fix mínimo, verificar.
---

# Unified Debug

Usar cuando hay un bug, error o comportamiento inesperado.

## Pasos
1. Reproducir el fallo exacto (comando, input, stack).
2. Localizar la capa que falla (lectura de código, no adivinar).
3. Formular una hipótesis y probar un cambio mínimo.
4. Verificar: rerun del fallo original + chequeo cercano de regresión.
5. Reportar causa raíz, fix y evidencia.

## Reglas
- No hacer refactors oportunistas.
- No afirmar "arreglado" sin ejecutar verificación.
- Si el entorno bloquea (red/dep), reportar bloqueo concreto.
