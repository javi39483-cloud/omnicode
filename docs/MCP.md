# MCP (Model Context Protocol) — OmniCode

OmniCode usa MCP a través del motor elegido.

## OpenCode (`opencode.json`)
Agregar servidores en `mcp`:

```json
{
  "mcp": {
    "filesystem": {
      "type": "local",
      "command": ["npx", "-y", "@modelcontextprotocol/server-filesystem", "."]
    },
    "git": {
      "type": "local",
      "command": ["npx", "-y", "@modelcontextprotocol/server-git"]
    },
    "web": {
      "type": "local",
      "command": ["npx", "-y", "@modelcontextprotocol/server-fetch"]
    }
  }
}
```

## Qwen Code
Configurar MCP en la configuración de Qwen Code según su versión (`qwen mcp` / settings). Usar los mismos servidores.

## Recomendados (según necesidad)
- `filesystem` / `git` — trabajo en repo
- `fetch/web` — docs y referencias
- `github` — issues/PRs
- DB (postgres/sqlite) — solo lectura por defecto

## Seguridad
- Por defecto `ask` para tools sensibles.
- No conectar MCP con credenciales de producción sin alcance mínimo.