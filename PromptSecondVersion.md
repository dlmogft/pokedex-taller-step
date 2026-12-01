
Implementa un plan para añadir una tercera columna de botones para poder buscar los 18 Pokémon iniciales

Implementa un plan para añadir un campo con el número de pokemon bajo el campo de tipo del pokemon seleccionado

Implementa un plan para añadir una cuarta columna de botones para poder buscar los 24 Pokémon iniciales

Utiliza el agente pokedex-auditor para revisar el código
** Detecta si faltan pruebas (tests) para los cambios

Implementa un plan para hacer llamadas a la api para buscar pokemons, primero con el ID 1 e incrementando, hasta que de un error de no encontrado, para encontrar el ID máximo disponible
NO

Implementa un plan para añadir una etiqueta a la derecha del boton de busqueda indicando que hay 1025 pokemons

Implementa un plan para añadir una fila adicional de botones para poder buscar los 28 Pokémon iniciales

Implementa un plan para:
- Si se pulsa un boton para cargar un pòkemon, resaltarlo en rojo
- Si se busca un pokemon que corresponda a alguno de los botones, resaltar el boton correspondiente
- Si se busca un pokemon que no corresponda a ninguno de los botones, no resaltar ningun boton

Utiliza el agente pokedex-auditor para revisar el código

Puedes implementar un plan para implementar esas pruebas ?

Puedes implementar un plan para:
- Ejecutar una llamada inicial al cargar la aplicacion que ejecute https://pokeapi.co/api/v2/pokemon/ y guarde el campo count del JSON de respuesta
- Mostrar ese numero en la etiqueta 'Hay ... pokemons'

Implementa un plan para: 
- Añadir un campo con las habilidades del pokemon bajo el campo de tipo
- Obtener las habilidades llamando a https://pokeapi.co/api/v2/ability/{id or name}

Implementa un plan para: 
- Añadir un boton con la etiqueta Random a la derecha del boton Buscar
- Al clicarlo, cargar un pokemon aleatorio dentro de los disponibles. Resaltar boton si está entre los mostrados

Implementa un plan para introducir un boton en la esquina superior derecha (a la altura de 'buscar pokemon' y encima de 'hay xxx pokemons') para cambiar la web de estilo claro a oscuro. El boton debe ser pequeño y sin texto, con un icono que indique cambio de estilo.

Implementa un plan para:
- Anadir un radio button para poder elegir paginas de 28 o 56 pokemons a mostrar en la lista de botones. Por defecto es 28. Al cambiarlo, se recargan los botones de la lista y se mantiene el resaltado del pokemon cargado si está entre los mostrados. Se actualiza el numero de páginas y el rango mostrado en la parte superior. Se mantiene la funcionalidad de los botones de paginación.

Implementa un plan para mover el grupo de radio buttons de página a la misma fila que el campo de pagina y el boton 'Ir', manteniendo la alineacion a la izquierda. Rediucir el campo de numero de página a 3 digitos de longitud. No modifiques archivos de momento.



----

Puedes proponer otro agente util para este proyecto ?

Puedes crearlo y añadir su ejecucion al comando /revision-pokedex ?

Utiliza los agentes pokedex-auditor y pokedex-e2e-planner para revisar el código

Crea un comando para utilizar los agentes pokedex-auditor y pokedex-e2e-planner para revisar el código
* Creado /revision-pokedex
* Al ejecutarlo se listan evidencias / Huecos y riesgos de cobertura
* Despues de pedir que implemente los huecos, vuelta a ejecutarlo
* Vuelve a listar evidencias / Huecos y riesgos de cobertura
* Incluso en modo plan modifica archivos de tests

Crea un comando para usar Playwright MCP para abrir http://127.0.0.1:5173
* Creado /abrir-pokedex

Proceder con cambios
* arregla tests sobre la marcha

Puedes implementar un plan para modificar el boton de cambiar de estilo para mostrar un icono u otro segun si se puede cambiar a claro u oscuro ?

Puedes proponer otro comando con parametros util para este proyecto ?
/verificar-busqueda Pikachu ficha o /verificar-busqueda noexiste123 404

Puedes proponer algun plugin util para este proyecto ?

Puedes proponer otro agente util para este proyecto ?
/pokedex-live-smoke-tester
Puedes proponer un comando para usar solo ese agente ?
/smoke-pokedex

Puedes proponer tres agentes útiles para este proyecto para luego escoger el más util ?

Puedes proponer un comando con parametros para usar el agente creado ?

* Agentes estan en opencode.jsonc o en .opencode/agents/*.md ?
Mover alli los agentes

Puedes proponer un comando para listar los agentes y los comandos creados en el proyecto y sus características ?
/inventario
/inventario agentes
/inventario comandos
/onventario nombre_agente_o_comando

Puedes proponer un agente para ejecutar pruebas e2e y hacer in informe que incluya el % de cobertura, así como un comando para utilizarlo ?
agente
pokedex-e2e-runner
comando
/e2e-pokedex

Puedes proponer un comando para utilizar un agente cuyo nombre se pase por parametro ?

/usar-agente pokedex-auditor "Revisa la búsqueda por ID y patrones con asteriscos"
/usar-agente pokedex-auditor "Revisa la búsqueda por nombre sin asteriscos"
/usar-agente pokedex-auditor "Revisa la búsqueda por numero incluyendo inexistente"

Ejemplos de tareas a pasar como segundo parametro a /usar-agente pokedex-auditor

/usar-agente pokedex-auditor "Audita la búsqueda por ID: normalización, ceros iniciales, navegación a la página correcta y 404"
/usar-agente pokedex-auditor "Contrasta la búsqueda exacta sin * y los patrones con * con README.md y AGENTS.md"
/usar-agente pokedex-auditor "Revisa la paginación, los offsets de 28 y la validación del campo Ir"
/usar-agente pokedex-auditor "Audita los estados de carga, red y 5xx y la recuperación tras un error"
/usar-agente pokedex-auditor "Busca incumplimientos del contrato y huecos de cobertura E2E; cita severidad y ruta/línea"

/usar-agente pokedex-search-flow-reviewer "Revisa que las búsquedas de texto sin * sean exactas y no muestren sugerencias tras un 404"
/usar-agente pokedex-search-flow-reviewer "Comprueba la búsqueda por ID, incluidos los ceros iniciales, y el resaltado del resultado"
/usar-agente pokedex-search-flow-reviewer "Audita patrones con * al inicio, en medio, al final y con varios fragmentos; señala casos sin cobertura"
/usar-agente pokedex-search-flow-reviewer "Revisa las carreras de búsqueda y si las respuestas antiguas pueden sobrescribir la consulta actual"
/usar-agente pokedex-search-flow-reviewer "Propón escenarios E2E con mocks para búsqueda exacta, IDs y patrones, sin editar ni ejecutar pruebas"

/usar-agente pokedex-e2e-planner "Propón un E2E para el catálogo cuando hay más de 2000 Pokémon"
/usar-agente pokedex-e2e-planner "Revisa la cobertura de búsqueda por ID y propone casos para IDs inexistentes"
/usar-agente pokedex-e2e-planner "Diseña escenarios con mocks para patrones con * al inicio, en medio y con fragmentos fuera de orden"
/usar-agente pokedex-e2e-planner "Propón pruebas para errores de red y 5xx al cargar el catálogo, indicando el resultado visible"
/usar-agente pokedex-e2e-planner "Compara la cobertura E2E actual de paginación y selección; enumera huecos con precondición, mock y aserción"

/usar-agente pokedex-accessibility-reviewer "Revisa el foco y la navegación por teclado al recorrer coincidencias"
/usar-agente pokedex-accessibility-reviewer "Audita nombres accesibles y aria-describedby del campo de búsqueda"
/usar-agente pokedex-accessibility-reviewer "Evalúa si el resaltado de selección se distingue en tema claro y oscuro"
/usar-agente pokedex-accessibility-reviewer "Revisa si role=status anuncia la página y el rango después de buscar un Pokémon de otra página"
/usar-agente pokedex-accessibility-reviewer "Revisa teclado y foco al ocultarse los controles de paginación en los límites"

Ejemplos de tareas a pasar como segundo parametro a /usar-agente pokedex-live-smoke-tester

/usar-agente pokedex-live-smoke-tester "Inspecciona la vista inicial y describe título, contador, lista y ficha"
/usar-agente pokedex-live-smoke-tester "Busca el Pokémon 25 y describe la ficha y el botón resaltado"
/usar-agente pokedex-live-smoke-tester "Busca Mew por nombre y describe el resultado observado"
/usar-agente pokedex-live-smoke-tester "Prueba Random, alterna a tema oscuro y vuelve al tema claro"
/usar-agente pokedex-live-smoke-tester "Busca el ID 999999 e informa del mensaje mostrado y de si queda una ficha anterior"

Ejemplos de tareas a pasar como segundo parametro a /usar-agente pokedex-e2e-rummer

/usar-agente pokedex-e2e-runner "Ejecuta toda la suite E2E e informa tests pasados, fallidos y omitidos"
/usar-agente pokedex-e2e-runner "Ejecuta la suite completa y destaca los resultados de búsqueda por ID y 404"
/usar-agente pokedex-e2e-runner "Ejecuta E2E y detalla los fallos relacionados con patrones de asteriscos"
/usar-agente pokedex-e2e-runner "Ejecuta E2E y entrega la matriz de cobertura de requisitos definida en sus instrucciones"

Plan para crear comando /ejecutar-pokedex que haga como /abrir-pokedex pero ejecutando antes npm run dev

-----

Puedes proponer un plan para implementar paginación en los botones para cargar pokemons:
- La carga de páginas se haria con los endpoints /pokemon/?limit=28&offset=0 (primera), /pokemon/?limit=28&offset=28 (segunda), /pokemon/?limit=28&offset=56 (tercera), etc
- Añadir botones con etiqueta '<' y '>' a la derecha de 'Lista de Pokemon'. EL boton '<' no será visible en la primera página, y el boton '>' no será visible en la última. Al clicarlos se visualizaran los 28 botones de la pagina correspondiente con los nombres
- Mantener funcionalidad del resaltado 

Puedes proponer un plan para mostrar, en el texto superior, el rango de pokemons mostrado
Ex: Página 1 de 49. Mostrando 1 a 28. Selecciona un Pokémon de la lista o búscalo por nombre o ID.

Puedes proponer un plan para mostrar la página correspondiente cuando se carga un pokemon aleatorio clicando random y resaltar el boton correspondiente ?
Puedes proponer un plan para mostrar la página correspondiente cuando se busca un pokemon por nombre o numero y resaltar el boton correspondiente ?

Puedes proponer un plan para implementar:
- Añadir botones con etiqueta '<<' y '>>' a la izquierda y derecha de los botones de paginacion. Al clicarlos se visualizará la primera y la última pagina respectivamente.
- EL boton '<<' no será visible en la primera página, y el boton '>>' no será visible en la última.
- Mantener funcionalidad del resaltado

Puedes proponer un plan para implementar:
- Añadir campo donde entrar el número de página y boton con etiqueta 'Ir' en una fila debajo de los botones de paginacion. Al clicar 'Ir' se irá a la página correspondiente.
- Los dos campos se alinearan a la derecha 
Puedes poner la etiqueta 'Pagina', el campo (de tamaño cuatro dígitos) y el boton todos en la misma fila ?

Puedes proponer un plan para que cuando se seleccione un pokemon con boton o con random se ponga el numero en el campo del buscador ?

Puedes proponer un plan para sustituir las etiquetas de los botones <, >, <<, >> por iconos de flechas ?

Implementar un plan para:

- Hacer una llamada inicial al cargar la aplicación, https://pokeapi.co/api/v2/pokemon/?limit=2000, i guardar en una lista todos los nombres de los pokemons existentes, que vienen en el campo name de cada elemento
- Cuando se introduce un valor en el campo del buscador
-- En caso de introducir un número, hacer la busqueda como hasta ahora
-- En caso de que se introduzca algun caracter alfanumérico:
--- Si el pokemon existe, cargarlo como asta ahora
--- Si el pokemon no existe, buscar entre los nombres cargados al inicio todos los pokemons que empiecen por la palabra introducida. Añadir botones de paginacion en la ficha de la derecha, a la derecha del nombre del pokemon, para paginar entre todos los pokemons encontrados que empiecen por la palabra

Implementar un plan para:

- Cuando se entre una busqueda alfanumerica y el pokemon no existe, buscar entre los nombres cargados al inicio todos los pokemons que empiecen por la palabra introducida solo si se ha puesto un asterisco al final (ejemplo Pi*). Si no se ha puesto el asterisco, devolver que no existe

Implementar un plan para:

- Cuando se entre una busqueda alfanumerica y el pokemon no existe, ampliar el mecanismo de la busqueda con un asterisco al principio o en medio de la palabra de búsqueda, ex: *achu o Pi*u

Implementar un plan para:
- Modificar el texto 'Buscar Pokémon' para indicar que se puede buscar por numero o nombre
- Conocar un texto debajo del campo de búsqueda en letra más pequeña (como la de la label 'Hay 1351 Pokémon') indicando que se puede buscar con asteriscos

Implementar un plan para:
- Mover la etiqueta 'Hay xxxx pokemons' a la misma linea horizontal de la label 'Página X de Y...'/'Ficha de nnn cargada', alineada a la derecha y con el mismo tamaño de letra

Implementar un plan para:
- Al cargar la aplicación, situar el foco inicialmente en el campo de búsqueda
- Añadir boton de Inicio a la derecha del de Random, al clicarlo se volverá al estado inicial de la aplicación, sin ningun pokemon cargado

Puedes proponer otras caracteristicas de cada pokemon a mostrar en la ficha ?

Propon un plan para:

- Si las estadisticas base tienen un número máximo, mostrar cada una en una barra horizontal que marque el número con respecto al máximo

Propon un plan para:

- Mover la label y valor del peso a otra columna a la derecha de la altura

Propon un plan para:

- Poner un fondo de otro color a la imagen del pokemon

Propon un plan para:

- Poner la experiencia base en una barra horizontal, si hay un valor maximo

----

Puedes proponer un lugar del proyecto donde enumerar brevemente los agentes existentes ?

Usa Playwright MCP para abrir la URL local real. Busca Pikachu y después noexiste123. Describe lo observado. Luego completa solo la aserción TODO del test usando el fixture existente. No cambies configuración ni la aplicación.

Alternativa:
Usa Playwright MCP para abrir http://127.0.0.1:5173