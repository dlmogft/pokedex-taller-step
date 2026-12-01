---
description: Verifica una búsqueda en la Pokédex con Playwright MCP
agent: plan
---

Verifica una búsqueda en la Pokédex local usando Playwright MCP.

- Consulta: `$1` (nombre o ID; obligatoria).
- Resultado esperado: `$2` (`ficha` o `404`; por defecto, `ficha`).

Ejemplos: `/verificar-busqueda Pikachu ficha` y `/verificar-busqueda noexiste123 404`.

Abre `http://127.0.0.1:5173`, usa la etiqueta `Buscar Pokémon por nombre o número` y el botón `Buscar` para realizar exactamente esa búsqueda. Espera a que la interfaz deje el estado de carga y describe lo observado:

- Para `ficha`, informa del encabezado, tipos, habilidades, número y si se resalta un botón correspondiente.
- Para `404`, informa del mensaje de alerta y si la ficha anterior se limpió.
- Compara la expectativa con el resultado, pero no fuerces un resultado ni presentes fallos de red como 404.

Si falta la consulta, pide una antes de navegar. Si Playwright MCP no está disponible o la conexión local falla, describe el error y detente. No arranques servidores, no uses la terminal, no instales navegadores y no cambies archivos ni configuración. Aclara que esta comprobación usa la web local y no es una prueba E2E con mocks.
