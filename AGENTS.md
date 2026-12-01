# Instrucciones del proyecto

## Alcance

- Esta es una Pokédex educativa para ejecutarse localmente.
- La funcionalidad incluye consultar Pokémon en páginas de 28, buscar por nombre o ID y buscar prefijos de nombre sobre un catálogo inicial de nombres; no descargues detalles masivos.
- No añadas registro, inicio de sesión, base de datos propia, backend ni despliegue.
- No emprendas un rediseño visual complejo ni añadas librerías nuevas, salvo que se solicite expresamente.
- Limita el trabajo a este proyecto. No trabajes con repositorios de clientes ni copies a ellos código o materiales.
- Las consultas reales a la PokéAPI son GET. Para las pruebas, conserva los mocks y datos sintéticos existentes.
- No presentes funciones incompletas como implementadas ni cambies el alcance sin una solicitud explícita.

## Funcionalidad

La funcionalidad prevista para la web incluye:

- Una lista paginada de 28 Pokémon por página por defecto, o 56 si se elige en el grupo de radio `Pokémon por página`; se presenta en cuatro columnas en pantallas amplias y de forma adaptable en pantallas estrechas. Usa `limit` del tamaño elegido y offsets `0`, `tamaño de página`, `2 × tamaño de página`, etc.
- Al iniciar, carga los nombres de PokéAPI con `limit=2000` (y offsets adicionales si `count` supera 2000); almacena únicamente los campos `name`, sin cargar detalles.
- Controles `Primera página` (`<<`), `Página anterior` (`<`), `Página siguiente` (`>`) y `Última página` (`>>`). Oculta los dos controles de inicio en la primera página y los dos de final en la última. El total del `/pokemon/` determina el número de páginas.
- Debajo de los controles de paginación, coloca en una fila alineada a la izquierda el grupo de radio `Pokémon por página`, la etiqueta `Página`, el campo `Número de página` (ancho para tres dígitos) y el botón `Ir`. En pantallas estrechas la fila puede adaptarse sin desbordarse. Acepta enteros desde 1 hasta el total de páginas; una entrada inválida muestra un error y conserva la página actual.
- Tras cargar una página, `role="status"` informa `Página {página} de {total}. Mostrando {inicio} a {fin}.` y conserva la instrucción de búsqueda/selección. El rango usa la cantidad realmente cargada; si no se conoce el total, omite `de {total}` y si no hay resultados indica `Mostrando 0 Pokémon.`
- Una etiqueta que muestra `Hay {count} Pokémon`, usando el campo `count` de `/pokemon/`; si falla esa llamada, muestra `Total no disponible`. Se alinea a la derecha en la misma fila que `role="status"` y usa el mismo tamaño de letra.
- Un botón `Random` elige una entrada con `limit=1` y un `offset` aleatorio dentro de `count`; carga la página que contiene ese offset y resalta el botón correspondiente. Queda desactivado si falta el recuento o es cero.
- Al cargar la aplicación, el campo de búsqueda recibe el foco. El botón `Inicio`, a la derecha de `Random`, restablece la búsqueda, ficha, selección, errores y página visible; devuelve el foco al buscador y conserva recuento, catálogo y tema. Una respuesta pendiente u obsoleta no debe restaurar una ficha.
- Al seleccionar un Pokémon desde la lista o con `Random`, tras obtener su detalle se copia su `id` al campo de búsqueda. Si se escribe un borrador mientras la selección/Random está pendiente, se conserva incluso sin enviar; una respuesta obsoleta no debe sobrescribirlo.
- Un botón pequeño de icono junto a la etiqueta del buscador alterna entre tema claro y oscuro; expone el estado con `aria-label` y `aria-pressed`.
- Al seleccionar desde la lista o buscar un Pokémon, se resalta su botón en rojo. Una búsqueda válida usa el `id` del detalle para cargar la página que lo contiene (`offset=floor((id-1)/tamaño de página) × tamaño de página`); al cambiar de página o tamaño y volver, reaplica el resaltado si el Pokémon seleccionado aparece en ella.
- Búsqueda remota por nombre o ID.
- La búsqueda numérica sin `*` sigue consultando por ID. La búsqueda de texto sin `*` es exacta y no ofrece sugerencias al dar 404. Si el texto contiene `*`, cada asterisco representa cualquier secuencia de caracteres y los fragmentos literales deben aparecer en orden; una entrada formada solo por asteriscos es inválida. Si hay varias coincidencias, la ficha muestra controles accesibles junto al nombre para recorrerlas. No conviertas fallos de red o 5xx en búsquedas por patrón.
- Una ficha con el nombre, la imagen sobre un fondo suave adaptado al tema y un selector accesible vertical para las variantes de sprite disponibles, a la derecha de la imagen en escritorio y debajo en pantallas estrechas. El número (`id`) aparece antes de los tipos, junto con altura, peso, experiencia base con barra de escala `0–255` y valor real visible, estadísticas base en barras con escala `0–255` y valor numérico, y habilidades consultadas en `/ability/{id-o-nombre}/`. El texto alternativo describe la variante visible. La barra de experiencia se satura en el máximo sin truncar el valor numérico. Altura y peso se muestran con unidades convertidas desde el detalle, en columnas contiguas cuando hay espacio y apiladas en pantallas estrechas; las habilidades ocultas se identifican con `is_hidden` y aparecen debajo de los tipos; un fallo parcial no oculta la ficha.
- La ficha agrupa la identificación (número y tipos cerca del nombre y la imagen), los datos físicos, combate y los selectores de movimientos y objetos con encabezados jerárquicos.
- Las barras de experiencia y estadísticas base usan rangos de color: verde (0–63), azul (64–127), naranja (128–191) y rojo (192 o más). Las barras se saturan en 255 y mantienen visible el valor real.
- Los nombres de `moves[].move.name` se muestran en un selector nativo accesible, con etiqueta y total; comienza con `Selecciona un movimiento` y se desactiva si no hay datos. No se consulta un endpoint por cada movimiento.
- Los nombres de `held_items[].item.name` se muestran en un selector nativo accesible, con etiqueta y total; comienza con `Selecciona un objeto` y se desactiva si no hay datos. No se consulta un endpoint por cada objeto.
- Estados visibles de carga, Pokémon no encontrado (404) y fallo de red.

La lista paginada y el catálogo inicial solicitan únicamente nombres; pide el detalle al seleccionar o buscar un Pokémon.

## Forma de trabajar

- Antes de cambiar código, revisa `README.md`, `package.json` y los archivos pertinentes.
- Haz cambios pequeños y limitados al objetivo solicitado. Evita refactorizaciones, dependencias o cambios al lockfile que no sean necesarios.
- Conserva las etiquetas accesibles y los contratos descritos en `README.md`; no cambies la interfaz para hacer pasar una prueba.
- Para mostrar datos externos, crea nodos y usa `textContent`. No insertes contenido de la API con `innerHTML`.
- No elimines ni vacíes pruebas para ocultar fallos. Si una prueba falla, informa del resultado real y del motivo conocido.
- Al terminar, resume los archivos modificados y las comprobaciones realizadas. No afirmes haber ejecutado una comprobación que no se haya ejecutado.

## Instalación y ejecución local

Se requiere Node.js de la rama 24, versión 24.19.0 o posterior, y npm. Desde la carpeta que contiene `package.json`:

1. `npm.cmd ci` instala las dependencias fijadas en el lockfile.
2. `npx.cmd playwright install chromium` instala Chromium para las pruebas.
3. `npm.cmd run dev` inicia el servidor de desarrollo. Abre <http://127.0.0.1:5173> y conserva la terminal abierta; `Ctrl+C` lo detiene.

### Reglas para ejecutar comandos de Node.js

- Usa siempre `npm.cmd` en lugar de `npm` al ejecutar comandos de npm.
- Usa siempre `npx.cmd` en lugar de `npx` al ejecutar comandos de npx.
- No ejecutes scripts de PowerShell (`.ps1`), ya que las políticas corporativas pueden bloquearlos.
- No intentes modificar las políticas de ejecución de PowerShell.
- Para iniciar el servidor de desarrollo, usa `npm.cmd run dev`.
- No asumas que Node.js o npm no están disponibles porque falle un comando de npm.

No cambies el puerto configurado para evitar una instancia anterior: Vite usa `--strictPort`.

## Scripts disponibles

Usa los scripts definidos en `package.json`:

- `npm.cmd run dev`: inicia Vite en `127.0.0.1:5173`.
- `npm.cmd run build`: genera la compilación de producción.
- `npm.cmd run preview`: sirve la compilación localmente en `127.0.0.1:4173`; ejecútalo después de `npm.cmd run build`.
- `npm.cmd run test:e2e`: ejecuta las pruebas de Playwright. Playwright inicia Vite automáticamente si hace falta y usa el servidor de desarrollo en el puerto 5173.

Antes de terminar un cambio que afecte a la aplicación, ejecuta `npm.cmd run build` y `npm.cmd run test:e2e` si el entorno lo permite. Las pruebas usan mocks y verifican las llamadas iniciales, el catálogo de nombres, recuento, offsets y límites de paginación, selección y persistencia del resaltado, búsqueda exacta y por prefijo, caché en ambos sentidos, ID inexistente, habilidades por nombre/ID, orden, estados de carga, errores y concurrencia, teclado/foco y responsive; informa de los resultados reales y no elimines ni debilites aserciones para conseguir un resultado verde.

# Permisos

- `opencode.jsonc` solicita confirmación (`Ask`) antes de editar archivos (`edit`) y ejecutar comandos de terminal (`bash`).
- Los comandos desconocidos también requieren confirmación: el archivo no declara una excepción ni un modo distinto para ellos.
- Estas confirmaciones no son un sandbox del sistema operativo.
