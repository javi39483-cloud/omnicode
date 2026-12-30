# OmniCode - 20 Modelos Gratuitos con Rotación Automática

**Unificado para OpenCode, Claude Code y Qwen Code.**

## 📦 Instalación Rápida (desde Android / Termux)

Si estás en un dispositivo Android, la forma más fácil es usar **Termux** (disponible en F-Droid o Play Store) y ejecutar este único comando:

```bash
pkg install git python jq -y && git clone https://github.com/javi39483-cloud/omnicode.git && cd omnicode && bash scripts/setup.sh
```

El script `scripts/setup.sh` descargará y configurará automáticamente:

- `.opencode/credentials.json` (login automático OpenRouter)
- `.opencode/rate-limit-fallback.json` (20 modelos, rotación `cycle`, cooldown 10s)
- `.config/opencode/opencode.json` (proveedores y 20 modelos)
- `.claude/settings.json` (variables de entorno OpenRouter)
- `omnicode/.omnicode/free-models.yaml` (catálogo 11x1M + 9 backup)
- `omnicode/.omnicode/model-profiles.yaml` (perfil `free_20`)

Después de ejecutar el script:
1. Reinicia OpenCode / Claude Code.
2. Ejecuta `/models` o `/model`.
3. Primera vez: se abrirá el navegador a `https://openrouter.ai/keys` para loguearte (solo una vez).
4. Siguientes veces: ya no aparecerá, usa la key guardada.

## 📱 Instalación Manual (solo navegador, sin Termux)

Si no quieres instalar Termux, puedes configurarlo manualmente desde el navegador de tu Android:

1. **Abre el navegador** y ve a mi repositorio:
   ```
   https://github.com/javi39483-cloud/omnicode
   ```

2. **Descarga estos 5 archivos esenciales** (clic en cada uno → "Raw" → "Download"):

   | Archivo | URL directa |
   |---------|-------------|
   | `.opencode/credentials.json` | `https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/.opencode/credentials.json` |
   | `.opencode/rate-limit-fallback.json` | `https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/.opencode/rate-limit-fallback.json` |
   | `opencode.json` | `https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/opencode.json` |
   | `omnicode/.claude/settings.json` | `https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/omnicode/.claude/settings.json` |
   | `omnicode/.omnicode/free-models.yaml` | `https://raw.githubusercontent.com/javi39483-cloud/omnicode/master/omnicode/.omnicode/free-models.yaml` |

3. **Guarda cada archivo** en un editor JSON/YAML (hay apps gratuitas en Play Store).
4. **Genera tu key OpenRouter** en: `https://openrouter.ai/keys` (gratis, toma 1 minuto).
5. **Pega la key** en la variable de entorno de tu app de IA (Claude Code móvil → Ajustes → API keys).

## 🛠️ Estructura del Repo

Este repositorio incluye toda la configuración necesaria para tener 20 modelos gratuitos con rotación automática al agotarse la cuota:

- `scripts/install-omni.ps1` - Script PowerShell para Windows (único comando).
- `scripts/setup.sh` - Script Shell para Termux/Android.
- `.omnicode/free-models.yaml` - Catálogo 11x1M + 9 backup modelos.
- `.omnicode/model-profiles.yaml` - Perfil `free_20` por defecto.
- `omnicode.config.json/yaml` - Configuración de routing unificada.
- `opencode.json` + `.config/opencode/opencode.json` - Proveedores OpenCode.
- `.claude/settings.json` - Configuración Claude + OpenRouter env.
- `.opencode/rate-limit-fallback.json` - Rotación automática 20 modelos.
- `.opencode/credentials.json` - Cache de login automático.

## 🔑 ¿Cómo obtener tu key OpenRouter?

1. Ve a: `https://openrouter.ai/keys`
2. Regístrate/Inicia sesión (es gratis).
3. Crea una key nueva.
4. La key sirve para todos los modelos `:free` del repositorio.

## 📬 Soporte

Si tienes problemas al instalar, abre un issue en el repositorio o revisa que estés usando la rama correcta: `master`.

---

**Repo:** `https://github.com/javi39483-cloud/omnicode`