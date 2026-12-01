---
description: Enumera los agentes y comandos locales con sus características
agent: plan
---

El filtro opcional es: `$ARGUMENTS`. Si está vacío, inventaría todos los agentes y comandos definidos en este proyecto.

Inspecciona los archivos Markdown de `.opencode/agents/` y `.opencode/commands/`. Si `opencode.jsonc` contiene definiciones locales inline de agentes o comandos, inclúyelas también, sin mostrar credenciales ni valores de entorno.

Devuelve dos tablas en castellano:

- **Agentes:** nombre/ID, archivo, descripción, modo, propósito resumido y permisos o restricciones relevantes.
- **Comandos:** nombre invocable (`/nombre`), archivo, descripción, agente asociado, parámetros (`$ARGUMENTS`, `$1`, etc.) y propósito resumido.

Aplica el filtro por tipo (`agentes` o `comandos`) o por nombre si se proporcionó. Si no hay coincidencias, dilo claramente. Distingue las definiciones encontradas de las que solo se mencionan en documentación. No invoques los agentes listados, no ejecutes los comandos listados ni sus bloques de shell, no consultes servicios externos y no edites archivos.
