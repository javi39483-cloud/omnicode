#!/bin/bash
# OmniCode Setup Script for Termux (Android)
# Autor: javi39483-cloud
# Este script descarga y configura los archivos esenciales de OmniCode.

set -e

echo "=== OmniCode Setup for Android ==="
echo ""

# Verificar si estamos en Termux
if [ -z "$PREFIX" ]; then
    echo "Advertencia: Este script está diseñado para Termux en Android."
    echo "Pero continuaremos de todos modos."
fi

# Crear directorios
mkdir -p "$HOME/.opencode"
mkdir -p "$HOME/.config/opencode"
mkdir -p "$HOME/.claude"

echo "[1/7] Descargando credenciales OpenRouter (login automático)..."
curl -sL "https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/.opencode/credentials.json" -o "$HOME/.opencode/credentials.json"
echo "   ✅ Descargado"

echo "[2/7] Descargando rate-limit-fallback (20 modelos + rotación automática)..."
curl -sL "https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/.opencode/rate-limit-fallback.json" -o "$HOME/.opencode/rate-limit-fallback.json"
echo "   ✅ Descargado"

echo "[3/7] Descargando opencode.json (proveedores y modelos)..."
curl -sL "https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/opencode.json" -o "$HOME/.config/opencode/opencode.json"
echo "   ✅ Descargado"

echo "[4/7] Descargando configuración Claude + OpenRouter..."
curl -sL "https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/omnicode/.claude/settings.json" -o "$HOME/.claude/settings.json"
echo "   ✅ Descargado"

echo "[5/7] Descargando catálogo de 20 modelos gratuitos..."
curl -sL "https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/omnicode/.omnicode/free-models.yaml" -o "$HOME/.omnicode/free-models.yaml" 2>/dev/null || \
    curl -sL "https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/omnicode/.omnicode/free-models.yaml" -o "./omnicode/.omnicode/free-models.yaml"
echo "   ✅ Descargado"

echo "[6/7] Descargando perfil free_20..."
curl -sL "https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/omnicode/.omnicode/model-profiles.yaml" -o "$HOME/.omnicode/model-profiles.yaml" 2>/dev/null || \
    curl -sL "https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/omnicode/.omnicode/model-profiles.yaml" -o "./omnicode/.omnicode/model-profiles.yaml"
echo "   ✅ Descargado"

echo "[7/7] Verificando instalaciones..."
if [ -f "$HOME/.opencode/credentials.json" ] && [ -f "$HOME/.opencode/rate-limit-fallback.json" ]; then
    echo ""
    echo "=== OmniCode configurado correctamente ==="
    echo ""
    echo "Siguientes pasos:"
    echo "1. Reinicia OpenCode / Claude Code (cierra y abre de nuevo)."
    echo "2. Ejecuta /models (OpenCode) o /model (Claude Code)."
    echo "3. Primera vez: se abrirá navegador a https://openrouter.ai/keys"
    echo "4. Sigue las instrucciones en pantalla."
    echo ""
    echo "¡Listo! Ya tienes 20 modelos gratuitos con rotación automática."
else
    echo ""
    echo "❌ Error: Algunos archivos no se pudieron descargar."
    echo "Por favor, descarga los archivos manualmente desde:"
    echo "https://github.com/javi39483-cloud/omnicode"
    exit 1
fi