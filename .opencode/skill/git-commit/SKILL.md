---
name: git-commit
description: Crea commits atómicos con mensaje claro, sin incluir secretos ni archivos basura.
---

# Git Commit

1. `git status` + `git diff` (staged/unstaged).
2. Agrupa por intención (un commit = una intención).
3. No incluyas `.env`, keys, providers.yaml, builds.
4. Mensaje: `tipo: resumen` (feat/fix/docs/refactor/test/chore).
5. Confirma con el usuario antes de commitear si hay duda. Nunca push forzado.