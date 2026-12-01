---
description: Inicia la Pokédex local si hace falta y la abre con Playwright MCP
agent: plan
---

Abre la Pokédex local en `http://127.0.0.1:5173` y describe el título y la vista inicial. Interacciones adicionales solicitadas: `$ARGUMENTS`.

Antes de iniciar Vite, comprueba si esa URL ya sirve esta Pokédex. Si ya está disponible, reutiliza el servidor y no inicies otro. Si no responde, desde la carpeta que contiene `package.json`, ejecuta únicamente el script existente `npm.cmd run dev` como proceso de larga duración en segundo plano mediante la herramienta de terminal; espera a que esté disponible y conserva el proceso abierto. No uses bloques `!` de shell para iniciar el servidor.

Usa `npm.cmd` en lugar de `npm` y `npx.cmd` en lugar de `npx` para cualquier comando npm/npx. No ejecutes scripts de PowerShell (`.ps1`) ni intentes modificar sus políticas de ejecución. Un fallo de un comando npm no demuestra que Node.js o npm no estén disponibles.

Si el servidor no se puede iniciar, el puerto está ocupado por otra aplicación o no puedes mantener el proceso en segundo plano, describe el error y detente; no termines procesos ajenos, no cambies el puerto y no instales dependencias. Si Playwright MCP no está disponible o la navegación local falla, informa del error observado y detente. No hagas búsquedas ni otras interacciones salvo que `$ARGUMENTS` lo solicite.
