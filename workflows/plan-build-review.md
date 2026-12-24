# Workflow: Plan -> Build -> Review

## 1) Plan (read-only)
- Definir objetivo, no-objetivos, restricciones.
- Identificar archivos y riesgos.
- Elegir modelo: `reasoning_strong` si hay riesgo/ambigüedad.

Salida: plan de 3-7 pasos + verificación.

## 2) Build
- Implementar por pasos pequeños.
- Después de cada paso, verificación estrecha.
- Si aparece incertidumbre, volver a inspeccionar código/docs.

## 3) Review
- Buscar bugs, regresiones, casos borde, falta de tests.
- Confirmar que no hay secretos/daños colaterales.

## 4) Ship (solo si el usuario pide)
- Commit atómico, mensaje claro.
- PR con resumen, pruebas y riesgos.
