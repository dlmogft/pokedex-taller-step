# Pokédex · Taller OpenCode 1 GFT

Plantilla educativa para una Pokédex local. La versión actual muestra Pokémon en páginas de 28 (por defecto) o 56, permite buscar por nombre o ID y encontrar coincidencias por prefijo; las pruebas E2E usan mocks.

## Arranca en tres pasos

Necesitas **Node 24 LTS, 24.19.0 o posterior de la rama 24** y npm. `.nvmrc` fija el entorno ensayado: 24.21.0. No cambies el entorno corporativo sin autorización. Las versiones técnicas fijadas NO equivalen a aprobación IT de GFT.

En una **terminal**, dentro de ESTA carpeta (la que contiene `package.json`):

```sh
npm ci
npx playwright install chromium
npm run dev
```

Abre **http://127.0.0.1:5173**. Conserva esta terminal; `Ctrl+C` detiene Vite. Si el puerto está ocupado, cierra la instancia anterior: `--strictPort` evita cambiar de URL sin avisar. No hay backend, login, datos de cliente ni despliegue.

En una segunda terminal, desde la misma carpeta:

```sh
npm run build
npm run test:e2e
npx playwright test e2e/pokedex.spec.js
```

Playwright Test inicia Vite automáticamente si no hay instancia; si ya hay una, comprueba que pertenece a ESTA carpeta. `npm run preview` sirve el build en **http://127.0.0.1:4173**, después de `npm run build`; las pruebas están configuradas para el servidor de desarrollo en 5173. La instalación inicial necesita acceso permitido al registro npm y al navegador. Las pruebas controladas NO necesitan Internet después de instalar.

## Qué se espera de esta versión

Resultado esperado: `npm run build` y `npm run test:e2e` pasan. Las pruebas E2E usan mocks y cubren el catálogo inicial de nombres sin detalles, el recuento, paginación con tamaños 28 y 56, offsets y límites, el cambio de tamaño conservando selección visible, saltos a primera/última página y mediante el campo de número, validación de valores y rangos visibles (incluida la última página parcial), el número de botones según el tamaño elegido, búsqueda exacta por nombre/ID, patrones con asterisco al inicio, al final y en medio, navegación entre coincidencias y rechazo de búsquedas sin comodín, el ID de ficha copiado al campo al seleccionar o usar Random, la conservación de borradores sin enviar durante cargas y respuestas obsoletas, caché en ambos sentidos, ID inexistente, habilidades por nombre/ID, deduplicación y errores, respuestas fuera de orden, carga y búsquedas concurrentes, resaltado y su restauración al volver de página, carreras de lista y detalle, teclado/foco, responsive, errores 404/red/5xx con recuperación, entrada vacía y sprite nulo. No soluciones un fallo eliminando o debilitando aserciones; guarda la salida real, incluso si falla. `AGENTS.md` y `.opencode/commands/aceptacion.md` contienen instrucciones del proyecto.

La prueba de accesibilidad también verifica la ubicación, el nombre accesible y la alternancia del control de tema.
Las pruebas de `Random` comprueban que `offset` corresponda al resultado mock, que se abra y resalte la página correspondiente (incluida la última), la prevalencia de una búsqueda posterior, count cero, fallos de red/5xx y activación por teclado.

## Dónde mirar antes de pedir cambios

| Archivo | Para qué sirve |
|---|---|
| `package.json` y `package-lock.json` | Scripts y dependencias exactas; usa `npm ci`, no regeneres el lock sin motivo |
| `index.html` | Estructura semántica y contrato de interfaz |
| `src/main.js` | Coordinación de eventos |
| `src/api.js` | Acceso a datos de PokéAPI |
| `src/ui.js` | Presentación segura |
| `fixtures/pikachu.json` | Ejemplo de detalle para Explore y prueba controlada |
| `playwright.config.js` | Chromium, servidor local y URL de Test |
| `e2e/pokedex.spec.js` | Mock, navegación, búsqueda y aserción |
| `e2e/mocks.js` | Interceptación cerrada de red pública y datos sintéticos |
| `opencode.jsonc` | Permisos y servidores MCP, solo para este proyecto |

## Contrato de API que debe leer Explore

Referencia primaria: [PokéAPI v2 — Pokémon](https://pokeapi.co/docs/v2#pokemon). Solo **GET**; la API pública no requiere cuenta ni credenciales. No confundas su acceso con la autenticación de OpenCode o Context7.

| Operación | URL | Datos necesarios |
|---|---|---|
| Catálogo inicial de nombres | `https://pokeapi.co/api/v2/pokemon/?limit=2000` | `count`, `results[].name`; si hay más de 2000, continúa con offsets de 2000; no se piden detalles |
| Página de nombres | `https://pokeapi.co/api/v2/pokemon/?limit={28|56}&offset={(página-1)*limit}` | `results`: elementos con `name` y `url`; se solicita una página cada vez |
| Recuento inicial | `https://pokeapi.co/api/v2/pokemon/` | `count` |
| Pokémon aleatorio | `https://pokeapi.co/api/v2/pokemon?limit=1&offset={aleatorio}` | `results[0]`: `name` y `url` |
| Detalle remoto | `https://pokeapi.co/api/v2/pokemon/{nombre-o-id}` | `id`, `name`, `height`, `weight`, `base_experience`, `stats[].stat.name`, `stats[].base_stat`, `sprites.front_default`, `types[].type.name`, `abilities[].ability.name`, `abilities[].is_hidden`, `moves[].move.name` y `held_items[].item.name`; todo en la misma petición de detalle |
| Habilidad del detalle | `https://pokeapi.co/api/v2/ability/{id-o-nombre}/` | `id`, `name` |

Al arrancar se solicita el recuento, la primera página de 28 nombres y un catálogo de nombres con `limit=2000` (en bloques sucesivos si el `count` es mayor); no se piden detalles ni habilidades al arrancar. El catálogo se usa para sugerencias por prefijo solo cuando la búsqueda contiene el comodín * en cualquier posición. La lista permite elegir 28 (por defecto) o 56 Pokémon por página y usa offsets `0`, `tamaño de página`, `2 × tamaño de página`, etc.; el recuento determina el total y cuándo ocultar los controles. Al cambiar el tamaño se recarga la lista y se conserva el resaltado si el Pokémon cargado está entre los resultados. El campo `Número de página` acepta valores entre 1 y el total; `Ir` carga el offset `(página-1) × tamaño de página`, y una entrada inválida deja la lista en la página actual. Al buscar un nombre alfanumérico que contiene `*`, cada asterisco representa cualquier secuencia de caracteres y los fragmentos literales se buscan en orden. Sin `*`, solo se busca el nombre exacto y el 404 se conserva. `*` sin prefijo es inválido. Los botones junto al nombre de la ficha permiten recorrer esos resultados y cada paso pide únicamente el detalle y las habilidades del Pokémon actual. Las búsquedas numéricas y los fallos de red/5xx no usan el filtro por prefijo. Al buscar un Pokémon exacto, el detalle aporta el `id`; se carga la página que lo contiene con `offset=floor((id-1)/tamaño de página) × tamaño de página` y se resalta el botón correspondiente. El orden de la lista paginada de PokéAPI se interpreta según el ID. Las habilidades se consultan una vez por recurso, en paralelo y con caché por nombre e ID; un fallo parcial no oculta el resto de la ficha. `pikachu` y `25` consultan el mismo recurso; normaliza espacios exteriores y mayúsculas (` Pikachu ` → `pikachu`), también el ID (`025` → `25`). Conserva caché por nombre e ID y evita que una respuesta antigua pise una búsqueda nueva.

`Random` elige un `offset` entre 0 y `count - 1` y solicita una sola entrada; no recorre ni descarga el catálogo completo. Calcula la página con `floor(offset / tamaño de página)`; si no está cargada, pide solo esa página de nombres y resalta el botón correspondiente. Tras cargar el detalle, copia su ID al campo de búsqueda. Si la página ya está cargada, no vuelve a pedirla. El botón permanece desactivado si no se pudo obtener `count`.

HTTP 404 significa Pokémon no encontrado. Un fallo de conexión significa que no se ha podido contactar. Un 5xx indica un problema del servicio y no debe convertirse en «no encontrado». Trata también la entrada vacía y un sprite nulo. Muestra carga y mensajes comprensibles; una consulta válida posterior debe limpiar el error anterior.

El fixture tiene nombre/ID de Pikachu, pero su imagen **es una tarjeta didáctica local original, NO representa a Pikachu ni un sprite oficial**. De los 28 nombres iniciales del mock, Pikachu usa el fixture y los otros 27 detalles son sintéticos. En uso real, la solución muestra la URL `sprites.front_default` devuelta por PokéAPI. El dibujo de prueba evita descargas públicas y no valida la exactitud de una imagen oficial.

## Contrato de interfaz: NO cambiar etiquetas para arreglar el test

| Elemento | Contrato estable |
|---|---|
| Campo de búsqueda | Etiqueta accesible exacta `Buscar Pokémon por nombre o número`; recibe el foco al abrir la aplicación y tiene ayuda visible y asociada que explica el comodín `*`. Al seleccionar de la lista o usar `Random`, muestra el ID del Pokémon cargado. La búsqueda manual conserva el texto escrito |
| Envío | Botón con nombre exacto `Buscar` |
| Selección aleatoria | Botón `Random`, desactivado hasta disponer del recuento de PokéAPI |
| Inicio | Botón a la derecha de `Random`; vuelve a la primera página, limpia búsqueda, ficha, selección y errores, y enfoca el buscador. Conserva recuento, catálogo y tema; las respuestas pendientes no restauran una ficha |
| Recuento | Etiqueta `Hay {count} Pokémon` con el `count` de la respuesta inicial de PokéAPI; si falla, muestra `Total no disponible`. Va alineada a la derecha en la misma fila que `role="status"` y usa el mismo tamaño de letra |
| Tema | Botón pequeño de solo icono, alineado con la etiqueta del buscador; alterna claro/oscuro con nombre accesible y `aria-pressed` |
| Lista | Región con nombre `Lista de Pokémon`; el grupo de radio `Pokémon por página` elige 28 (por defecto) o 56 botones seleccionables. La cuadrícula muestra cuatro columnas en pantallas amplias y se adapta a pantallas estrechas. `Primera página` (`<<`) y `Página anterior` (`<`) se ocultan en la primera; `Página siguiente` (`>`) y `Última página` (`>>`) se ocultan en la última. Al cambiar el tamaño se actualizan el número de páginas y el rango; se conserva el resaltado si el Pokémon cargado aparece entre los mostrados. Buscar por nombre o ID carga la página correspondiente y resalta el resultado |
| Coincidencias por patrón | Los `*` representan cualquier secuencia de caracteres; los fragmentos se buscan en orden y sin `*` la búsqueda alfanumérica es exacta. La ficha pagina las coincidencias |
| Salto de página | En la misma fila que el grupo de radio `Pokémon por página`, etiqueta `Página`, campo numérico `Número de página` (ancho para tres dígitos) y botón `Ir`, todo alineado a la izquierda; la fila puede adaptarse en pantallas estrechas. Acepta valores entre 1 y el total disponible |
| Ficha | Región `Ficha del Pokémon`, atributo `data-testid="pokemon-detail"` |
| Nombre en ficha | Encabezado cuyo texto es el `name` del recurso, en minúsculas; CSS puede capitalizar |
| Organización de ficha | Agrupa la identificación (número y tipos, cerca del nombre y la imagen), datos físicos, combate y los selectores de movimientos y objetos con encabezados jerárquicos |
| Imagen de ficha | `alt` describe la vista seleccionada, por ejemplo `Imagen frontal de pikachu`. Si hay variantes, un selector accesible vertical permite elegir frontal/trasera y normal/variocolor; aparece a la derecha del sprite en escritorio y debajo en pantallas estrechas. El sprite se presenta sobre un fondo suave adaptado al tema |
| Tipos de ficha | Nombres de `types[].type.name` |
| Características | Altura (`height` en decímetros, mostrada en metros) a la izquierda y peso (`weight` en hectogramos, mostrado en kg) en otra columna a la derecha cuando hay espacio; en pantallas estrechas se apilan. La experiencia base usa una barra de escala fija `0–255` y conserva visible el valor real; las estadísticas base (`stats[].base_stat`) también se muestran con barras y valores numéricos accesibles. Ambas barras son verdes (0–63), azules (64–127), naranjas (128–191) y rojas (192 o más) |
| Habilidades de ficha | Nombres obtenidos desde `/ability/{id-o-nombre}/`, debajo de los tipos; las habilidades con `is_hidden` se marcan como ocultas. Un error parcial no oculta la ficha |
| Movimientos de ficha | Selector nativo accesible (combo box) con etiqueta, total y nombres únicos de `moves[].move.name`; comienza con `Selecciona un movimiento` y se desactiva si no hay datos. No consulta un endpoint por movimiento |
| Objetos de ficha | Selector nativo accesible con etiqueta, total y nombres únicos de `held_items[].item.name`; comienza con `Selecciona un objeto` y se desactiva si no hay datos. No consulta un endpoint por objeto |
| Número en ficha | `Número: {id}`, aparece antes de los tipos |
| Botón seleccionado | El botón pulsado o correspondiente al resultado de búsqueda lleva resaltado rojo y `aria-pressed="true"` si está en la página visible; si no, ninguno queda seleccionado en esa página |
| Estado informativo | `role="status"`; al cargar una página muestra `Página {X} de {total}. Mostrando {inicio} a {fin}.` y la instrucción de búsqueda/selección. El rango se basa en los resultados realmente cargados; sin recuento omite `de {total}` y con lista vacía dice `Mostrando 0 Pokémon.` |
| Error visible | `role="alert"`, sin conservar una ficha anterior como resultado de la nueva consulta |
| 404 | `No se encontró ese Pokémon. Prueba otro nombre o ID.` |
| Red | `No se pudo conectar. Comprueba la conexión e inténtalo de nuevo.` |

Implementa con nodos y `textContent`; NO insertes nombres o tipos externos mediante `innerHTML`. No aceptes HTML de la API como instrucciones. Mantén el alcance local y usa solo datos públicos/sintéticos.

## Terminal y chat OpenCode son lugares distintos

| Dónde | Ejemplos |
|---|---|
| Terminal del sistema, en esta carpeta | `npm ci`, `npm run dev`, `opencode --version`, `opencode mcp list`, `opencode` |
| Chat de OpenCode | `/connect`, `/models`, `/init`, `/inventario [filtro]`, `/usar-agente <agente> "<tarea>"`, `/ejecutar-pokedex [interacciones opcionales]`, `/e2e-pokedex [foco opcional]` y `/aceptacion` SOLO después de crearlo como ejercicio |

Para Explore: pide leer este README, `package.json`, el fixture y el test, explicar el contrato y proponer un plan **sin editar**. No crees comandos slash copiándolos en la terminal. Revisa cualquier archivo de instrucciones que genere `/init`; no compartas secretos.

`/inventario` enumera los agentes y comandos locales del proyecto; acepta `agentes`, `comandos` o un nombre para filtrar el resultado.
`/usar-agente` recibe el ID del agente local como `$1` y la tarea como `$2`; ejemplo: `/usar-agente pokedex-auditor "Revisa la búsqueda por ID"`.
`/ejecutar-pokedex` reutiliza la Pokédex local si ya está disponible; si no, inicia `npm run dev` y luego abre `http://127.0.0.1:5173` con Playwright MCP. El servidor queda activo y no se cambia el puerto.
`/e2e-pokedex` ejecuta la suite completa con mocks y genera un informe de resultados y cobertura de requisitos E2E; no mide cobertura de líneas de código.

## Agentes del proyecto

Los agentes locales están definidos en `.opencode/agents/`. Selecciona el agente adecuado desde el chat de OpenCode:

| Agente | Para qué sirve |
|---|---|
| `pokedex-auditor` | Revisa la implementación contra `README.md` y `AGENTS.md`, con hallazgos y evidencia. Solo lectura. |
| `pokedex-search-flow-reviewer` | Audita búsqueda exacta/ID, patrones `*`, paginación de coincidencias y carreras; solo lectura. |
| `pokedex-e2e-runner` | Ejecuta `npm run test:e2e` con los mocks y reporta resultados y cobertura de requisitos; no edita código. |
| `pokedex-e2e-planner` | Propone escenarios E2E, mocks y resultados observables. No edita ni ejecuta pruebas. |
| `pokedex-accessibility-reviewer` | Revisa semántica, teclado, foco, contraste y adaptación responsive. Solo lectura. |
| `pokedex-live-smoke-tester` | Inspecciona la web local con Playwright MCP; no inicia servidores ni usa la terminal. |

## MCP y modelo: comprobar por separado

`opencode.jsonc` usa sintaxis de OpenCode 1: `permission` singular, `mcp` por nombre, `type`, `enabled`. Pide confirmación para edición y terminal; no es un sandbox del sistema operativo. Playwright MCP se fija a **0.0.83** con `--isolated`: perfil separado, no aislamiento completo del equipo. Playwright **Test** es otro paquete (**1.64.1**) y tiene su propio navegador instalado arriba.

Context7 remoto usa `https://mcp.context7.com/mcp`. Autenticación, proxy y aprobación deben seguir la política acordada; no añadas claves a este archivo ni supongas que basta con la URL. Antes de clase, `opencode mcp list` y una llamada real por servidor deben comprobarse en el puesto autorizado. Este material configura MCP; **no afirma haber validado conexiones MCP ni cuentas en tu puesto**. Las conexiones corporativas al modelo ya acordadas se conservan, no se sustituyen por API keys ni nuevas suscripciones.

Fuentes: [OpenCode configuración](https://opencode.ai/docs/config/), [MCP](https://opencode.ai/docs/mcp-servers/), [Context7](https://github.com/upstash/context7), [Playwright MCP](https://github.com/microsoft/playwright-mcp), [Vite](https://vite.dev/guide/), [Playwright Test](https://playwright.dev/docs/intro).

## Si algo falla

- `npm ci` falla: revisa Node, proxy y acceso autorizado al registro. No desactives TLS ni añadas credenciales al ZIP.
- Chromium no aparece: vuelve a `npx playwright install chromium` por la vía autorizada. No confundas el navegador MCP con el de Test.
- No responde PokéAPI: usa los tests con mocks; el formador puede enseñar su respaldo. No presentes una ejecución simulada como acceso real.
- Recuperación: guarda tu carpeta y el estado de tu trabajo antes de abrir una copia limpia. **No copies la solución encima de tu trabajo**.
