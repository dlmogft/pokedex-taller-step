---
description: Revisa la Pokédex con auditoría, accesibilidad y planificación E2E
agent: plan
---

Revisa el código actual de la Pokédex. Alcance adicional solicitado: $ARGUMENTS

Invoca en paralelo, si es posible, estos tres subagentes; todos deben trabajar en solo lectura:

1. `pokedex-auditor`: contrasta la implementación con `README.md` y `AGENTS.md`; devuelve hallazgos con severidad y evidencia de archivo/línea.
2. `pokedex-e2e-planner`: revisa `e2e/pokedex.spec.js` y `e2e/mocks.js`; distingue cobertura existente de faltante y propone escenarios con precondición, mock y resultado observable.
3. `pokedex-accessibility-reviewer`: revisa semántica, nombres accesibles, estados, teclado, foco, contraste y presentación responsive con evidencia de archivo/línea.

Integra los tres informes en una sola respuesta en castellano:

- Separa defectos confirmados, riesgos y huecos de cobertura.
- Integra los hallazgos de accesibilidad sin confundir análisis estático con pruebas en navegador.
- Resuelve discrepancias entre agentes contrastándolas con los archivos actuales.
- Distingue resultados con mocks de consultas reales a PokéAPI.
- Cita rutas y líneas cuando estén disponibles.
- No afirmes que se ejecutaron pruebas si no se proporcionaron sus salidas.

No edites archivos, no cambies configuración y no ejecutes comandos. Si no puedes invocar alguno de los subagentes, indícalo explícitamente.

Si recomiendas comandos npm/npx como comprobaciones pendientes, usa siempre `npm.cmd` y `npx.cmd` (nunca `npm` o `npx` a secas). No los ejecutes durante esta revisión.
