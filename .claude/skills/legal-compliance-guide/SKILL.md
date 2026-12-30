---
name: legal-compliance-guide
description: Guía sistemática de 20 puntos legales para aplicaciones con Claude/IA, basada en la guía de Elkis Dev (8-dic-2026). Aplicable a cualquier proyecto para verificar cumplimiento de normativas de privacidad, términos, accesibilidad, licencias y más.
---

# legal-compliance-guide

Guía sistemática de 20 puntos legales para aplicaciones con IA, basada en la guía de [Elkis Dev](https://www.elkis.dev/guias/parte-legal-de-tu-app-con-claude) del 8 de diciembre de 2026. Esta habilidad puede reutilizarse en cualquier proyecto para verificar cumplimiento normativo.

## Checklist de 20 puntos (orden de prioridad recomendada)

Trabaja de a uno, en este orden (lo que se ve al pagar y al registrarse primero):

| # | Punto | Estado | Archivo/Comentario |
|---|-------|--------|-------------------|
| 1 | Política de privacidad | □ | Quiénes datos se guardan, para qué, con quiénes, cuánto tiempo, cómo ejercer derechos |
| 2 | Términos y condiciones | □ | Reglas del servicio, pagos, cancelación, responsabilidades |
| 3 | Política de reembolsos | □ | Plazo según país, cómo se pide, devolución y plazos |
| 4 | Datos de tu negocio | □ | Nombre/Razón social, identificación tributaria, domicilio, correo, teléfono |
| 5 | Precio total antes de pagar | □ | Monto final con impuestos y envío visible antes del botón |
| 6 | Banner de consentimiento de cookies | □ | Aceptar y Rechazar a mismo nivel, nada de analítica/pub antes de aceptar |
| 7 | Consentimiento en formularios | □ | Ninguna casilla marcada por defecto, texto que indica para qué es cada una |
| 8 | Solo datos necesarios | □ | Inventario de datos personales, eliminar los que no se usan, definir retención |
| 9 | SDK de terceros | □ | Lista de dependencias que envían datos fuera, qué datos, a qué empresa, si se pueden desactivar |
| 10 | Eliminación de cuenta y datos | □ | Botón "Eliminar mi cuenta y mis datos" dentro de la app, confirmación, borrado/anonimización |
| 11 | Consentimiento parental | □ | Si la app puede usarse por niños (<14 años Chile, <13/14 según país), flujo de autorización |
| 12 | Aviso de inteligencia artificial | □ | Informar claramente en cada lugar donde responde IA, visible desde el primer mensaje |
| 13 | Patrones oscuros | □ | Auditoría de temporizadores falsos, stock inventado, vergüenza al rechazar, cancelación difícil |
| 14 | Reseñas falsas | □ | Quitar reseñas de relleno/inventadas, dejar solo verificables con compra real |
| 15 | Afirmaciones sin respaldo | □ | Buscar frases como "la número uno", "garantizado", cifras de clientes no comprobables |
| 16 | Enlace de baja en los correos | □ | Enlace "Darse de baja" en pies de correo promocional, un clic, sin iniciar sesión |
| 17 | Texto alternativo | □ | Descripciones para todas las imágenes que muestran contenido, alt vacío para decorativas |
| 18 | Contraste | □ | Medir razón de contraste 4.5:1 mínimo (3:1 para texto grande), corregir en tokens de color |
| 19 | Navegación con teclado | □ | Flujos principales (registro, compra, cuenta) usable solo con teclado, Tab ordenado, foco visible |
| 20 | Licencias de fuentes e imágenes | □ | Inventario de todas las imágenes, íconos, tipografías con su origen y licencia |

## Flujo de trabajo

### Paso 1: Explorar el proyecto
Ejecutar esto al iniciar en cualquier proyecto:

```
- Revisar la estructura de carpetas y archivos principales
- Identificar tecnologías usadas (frontend, backend, base de datos, terceros)
- Mapear flujos críticos: registro, pago, formularios, correos, búsqueda de imágenes
```

### Paso 2: Aplicar puntos uno por uno

Para cada punto, seguir el prompt correspondiente de la guía Elkis Dev. El flujo es:

1. **Leer el prompt** de la tabla arriba
2. **Ejecutar el prompt** con Claude/Qwen en el proyecto actual
3. **Revisar los cambios** antes de aceptar
4. **Marcar el estado** (cumple/falta/no aplica) y anotar el archivo modificado
5. **Pasar al siguiente punto** solo cuando el actual quede aprobado

### Paso 3: Generar documentación

Al terminar los 20 puntos, generar automáticamente:

- `docs/politica-privacidad.md` (o la página /privacidad)
- `docs/terminos-y-condiciones.md` (o la página /terminos)
- `docs/licencias.md` (inventario de fuentes e imágenes)
- `docs/especificalegal.md` (resumen de todas las decisiones tomadas)

### Paso 4: Verificación final

Ejecutar pruebas para confirmar:

- El precio total mostrado coincide con el cobrado
- Los enlaces de baja funcionan con un clic
- El contraste de colores pasa el mínimo 4.5:1
- La navegación con teclado cubre todos los flujos
- Los textos alternativos existen en todas las imágenes

## Modelos recomendados por tarea

Según la guía AGENTS.md routing:

- **Análisis jurídico y de normativa** (puntos 1-15): modelo de razonamiento fuerte - `DeepSeek-R1` o `Qwen razonador`
- **Implementación de cambios** (componentes, páginas, configuraciones): modelo code - `DeepSeek-Coder/V3` o `Qwen-Coder`
- **Revisiones y QA rápidas** (puntos 16-20): modelo rápido/barato - `Qwen Flash` o `Claude Haiku`

## Uso en nuevos proyectos

Para reutilizar en un nuevo proyecto:

1. Copiar la carpeta `legal-compliance-guide` a la nueva ubicación
2. Ejecutar `omni sync` para alinear el contexto si el proyecto comparte dependencias
3. Ejecutar el skill y seguir el checklist punto por punto
4. Ajustar los prompts según la jurisdicción específica (Chile, UE, México, Colombia, etc.)

## Referencias normativas incluidas

La guía considera normativas vigentes al 8-dic-2026:

- **Chile**: Ley 21.719 (protección de datos, no rige totalmente hasta 15-oct-2027), Ley 19.496 (defensor del consumidor), Reglamento de Comercio Electrónico
- **Unión Europea**: RGPD, Directiva 2011/83 (consumidor), Directiva 2005/29 (publicidad), Directiva 2019/882 (accesibilidad), Regulamento (UE) 2024/1689 (IA)
- **México**: LFPDPPP (nueva, DOF 20-mar-2025), LFPC (reformada dic-2025)
- **Colombia**: Ley 1581/2012 (datos), Ley 1480/2011 (consumidor)
- **Tiendas de apps**: Pautas Apple y Google

## Inicio rápido

Para aplicar esta guía a un proyecto existente, ejecuta:

```
OmniCode: Iniciar revisión legal compliance-guide
```

El skill te guiará paso a paso por los 20 puntos, guardando el progreso en `.compliance-status.json` en la raíz del proyecto para reanudar sesiones futuras.