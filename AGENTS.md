# AGENTS.md (OmniCode)

## Misión
Construir software con un flujo de agente confiable, seguro y rápido, fusionando lo mejor de OpenCode, Claude Code, Qwen Code y modelos DeepSeek/Qwen.

## Reglas de trabajo
- **Lee antes de editar.** No adivines APIs ni rutas.
- **Mínimo cambio correcto.** Sin refactors no pedidos.
- **Verifica.** Ejecuta el test/build/lint más estrecho que pruebe el cambio; reporta qué verificaste.
- **Seguridad por defecto.** No expongas secretos; no ejecutes comandos destructivos sin confirmación.
- **Trazabilidad.** Resume archivos tocados, motivo y riesgos.

## Flujo preferido (fusión)
1. **Plan** (estilo OpenCode plan): entender alcance, archivos, riesgos.
2. **Research** (estilo Qwen/Claude): buscar en código/docs antes de inventar.
3. **Build** (estilo OpenCode build): implementar en pasos pequeños.
4. **Review** (estilo Claude Code): revisar bugs, regresiones, tests faltantes.
5. **Ship**: commit/PR solo cuando el usuario lo pida.

## Routing de modelos (guía)
- `plan/review/arquitectura`: modelo de razonamiento fuerte (DeepSeek-R1 / Qwen razonador / Claude / GPT alto).
- `coding profundo`: modelo code (DeepSeek-Coder/V3, Qwen-Coder).
- `edits rápidos/búsqueda`: modelo rápido/barato.
- `FIM/completado inline`: modelo con soporte fill-in-the-middle.

## Convenciones
- Preferir cambios pequeños y reversibles.
- No agregar dependencias sin necesidad.
- Tests primero cuando haya bug/regresión (TDD cuando aplique).
- Documentar decisiones en `docs/`.
