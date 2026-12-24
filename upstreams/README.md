# Upstreams (referencia para fusión)

Esta carpeta contiene clones locales (shallow) de los motores mezclados:

- `opencode/` <- https://github.com/anomalyco/opencode
- `qwen-code/` <- https://github.com/QwenLM/qwen-code

Se crean con:

```powershell
./scripts/sync-upstreams.ps1
```

No se commitean al repo (ver `.gitignore`). Se usan para inspeccionar e implementar porting/adapters en OmniCode.
