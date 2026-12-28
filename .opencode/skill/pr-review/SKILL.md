---
name: pr-review
description: Revisa PR/diff con foco en bugs, regresiones, seguridad y tests faltantes.
---

# PR Review

- Lee el diff completo y el contexto de los archivos tocados.
- Prioriza: bugs reales > regresiones > seguridad > tests faltantes > nit.
- Para cada hallazgo: severidad, archivo/línea, evidencia, fix.
- Verifica claims de "tested" contra lo que realmente se ejecutó.
- Salida: hallazgos primero, luego preguntas/residuos.