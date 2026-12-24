# Workflow: Debug sistemático

1. **Reproducir**: obtener error/comando/stack exacto.
2. **Aislar**: identificar capa que falla (input, lógica, integración, entorno).
3. **Hipótesis única**: un cambio a la vez.
4. **Fix mínimo**: parche más pequeño que resuelve la causa raíz.
5. **Verificar**: rerun del fallo + chequeo de regresión cercano.
6. **Registrar**: causa, fix, cómo prevenir.
