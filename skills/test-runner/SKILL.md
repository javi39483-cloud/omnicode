---
name: test-runner
description: Ejecuta la verificación más estrecha relevante (test/lint/build) y reporta evidencia.
---

# Test Runner

1. Detecta stack (package.json, pyproject, go.mod, Cargo.toml, etc.).
2. Elige el comando más estrecho que cubra el cambio.
3. Ejecuta y captura resultado.
4. Si falla, resume causa raíz y siguiente acción.
5. Reporta comando exacto + pass/fail. No digas "pasa" sin correrlo.