#!/bin/bash
# Legal Compliance Guide - Run Quick Start
# Aplica la guía de 20 puntos legales de Elkis Dev a un proyecto

set -e

echo "=== Legal Compliance Guide ==="
echo "Aplicando guía de 20 puntos legales de Elkis Dev (8-dic-2026)"
echo ""

# Verificar que estamos en un proyecto
if [ ! -f "AGENTS.md" ] && [ ! -f "CLAUDE.md" ]; then
    echo "⚠️  Advertencia: No se detectaron AGENTS.md o CLAUDE.md en el directorio actual"
    echo "   ¿Desea continuar de todos modos? (y/n)"
    read respuesta
    if [ "$respuesta" != "y" ]; then
        exit 1
    fi
fi

# Cargar estado existente si existe
if [ -f ".compliance-status.json" ]; then
    echo "📂 Cargando estado previo de cumplimiento..."
    # Aquí se podría integrar con el skill de OmniCode
fi

echo ""
echo "=== Checklist de 20 puntos ==="
echo "Orden recomendado (empezar por el punto 1):"
echo ""
echo "1. Política de privacidad"
echo "2. Términos y condiciones"
echo "3. Política de reembolsos"
echo "4. Datos de tu negocio"
echo "5. Precio total antes de pagar"
echo "6. Banner de consentimiento de cookies"
echo "7. Consentimiento en formularios"
echo "8. Solo datos necesarios"
echo "9. SDK de terceros"
echo "10. Eliminación de cuenta y datos"
echo "11. Consentimiento parental"
echo "12. Aviso de inteligencia artificial"
echo "13. Patrones oscuros"
echo "14. Reseñas falsas"
echo "15. Afirmaciones sin respaldo"
echo "16. Enlace de baja en los correos"
echo "17. Texto alternativo"
echo "18. Contraste"
echo "19. Navegación con teclado"
echo "20. Licencias de fuentes e imágenes"
echo ""

echo "=== Instrucciones ==="
echo "1. Revisa cada punto de la guía Elkis Dev"
echo "2. Ejecutar los prompts correspondientes con Claude/Qwen"
echo "3. Modificar el proyecto según sea necesario"
echo "4. Marcar el estado en docs/especificalegal.md"
echo "5. Verificar con las pruebas incluidas en la skill"
echo ""

echo "=== Para reanudar una sesión anterior ==="
echo "Si hay archivo .compliance-status.json, el skill retomará desde donde dejó."
echo ""

echo "=== Buen trabajo! ==="
echo "Al terminar los 20 puntos, generará docs/politica-privacidad.md,"
echo "docs/terminos-y-condiciones.md, docs/licencias.md y docs/especificalegal.md"