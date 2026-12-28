---
name: migrate
description: Planifica y ejecuta migraciones (código/config/schema) con rollback y verificación.
---

# Migrate

1. Identifica estado origen/destino y compatibilidad.
2. Haz backup/checkpoint antes (git branch/stash o backup db).
3. Pasos pequeños, reversibles; no mezclar refactor con migración.
4. Verifica en cada paso (tests, smoke, queries).
5. Documenta rollback y riesgos. Para schema: preferir cambios backward-compatible.