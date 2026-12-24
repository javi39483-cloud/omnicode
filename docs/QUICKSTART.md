# Quickstart

## 1) Abrir con OpenCode
```powershell
cd "C:\Users\Compras Publicas\omnicode"
./scripts/bootstrap.ps1
opencode .
```

## 2) Elegir modo
- **plan**: analiza y diseña (no edita). Úsalo para entender y decidir.
- **build**: implementa cambios.
- **review** (subagente): pide "revisa este diff" para hallazgos.
- **research** (subagente): pide "investiga cómo funciona X en el código".

## 3) Usar el routing de modelos
- Mira `.omnicode/model-profiles.yaml`.
- Ajusta proveedor/modelo según tu presupuesto.
- Regla práctica:
  - decisión difícil / seguridad -> reasoning fuerte
  - codificar feature -> coding fuerte
  - cambio chico -> fast

## 4) Flujo recomendado
Sigue `workflows/plan-build-review.md`.

## 5) "Con lo que tenemos" (tu entorno actual)
Este repo está pensado para usarse **dentro de OpenCode** (el que ya usas). No reemplaza OpenCode; lo potencia con configuración, agentes, workflows y routing multi-modelo (DeepSeek/Qwen/Claude/OpenAI/Ollama) + ideas de Qwen Code y disciplina de Claude Code.
