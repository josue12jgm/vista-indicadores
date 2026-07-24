# Estructura del proyecto

## Descripción general

SIRA es una interfaz de seguimiento de indicadores de programas derivados del Plan Estatal de Desarrollo 2021-2027. El proyecto utiliza HTML, CSS y JavaScript nativo en el frontend y Express para servir la aplicación. El repositorio conserva una API REST local demostrativa, mientras que el navegador consume la API externa configurada.

La aplicación se sirve en `http://localhost:3210`. La jerarquía se construye desde un catálogo JavaScript estático y el navegador consulta `https://indicadores-api-pruebas.onrender.com/api/indicadores` para completar los datos dinámicos.

## Árbol de archivos

El árbol omite `node_modules/` porque contiene dependencias instaladas y no código mantenido por el proyecto.

```text
vista indicadores/
├── .gitignore
├── ESTRUCTURA_PROYECTO.md
├── analisis-diseno.json
├── index.html
├── package.json
├── package-lock.json
├── css/
│   ├── sidebar.css
│   └── styles.css
├── js/
│   ├── app.js
│   ├── api.js
│   ├── catalog.js
│   ├── config.js
│   ├── data.js
│   ├── state.js
│   ├── utils/
│   │   ├── collections.js
│   │   ├── csv.js
│   │   ├── format.js
│   │   ├── indicatorMetrics.js
│   │   ├── reportPackages.js
│   │   └── theme.js
│   └── views/
│       └── sidebar.js
├── server/
│   ├── app.js
│   ├── index.js
│   ├── routes/
│   │   ├── indicadores.routes.js
│   │   └── programas.routes.js
│   └── services/
│       └── programRepository.js
└── test/
    ├── api.test.js
    ├── csv.test.js
    ├── indicatorMetrics.test.js
    ├── navigation.test.js
    ├── reportPackages.test.js
    ├── repository.test.js
    ├── server.test.js
    └── state.test.js
```

## Responsabilidad de cada archivo

| Archivo | Responsabilidad |
| --- | --- |
| `package.json` | Define scripts de ejecución y verificación, la versión mínima de Node y las dependencias. |
| `index.html` | Define el header SIRA, las barras de identidad, la navegación principal, el sidebar, el área principal y el footer institucional. Carga Chart.js, JSZip y `js/app.js`. |
| `css/styles.css` | Contiene tokens SIRA, navegación, tarjetas, selectores, reportes, tabla, fichas, gráficas, footer y reglas responsive. |
| `css/sidebar.css` | Define la navegación lateral jerárquica, su modo compacto y el drawer móvil. |
| `js/app.js` | Registra eventos, administra la navegación y renderiza las vistas, fichas y gráficas. |
| `js/api.js` | Consulta la API configurada con timeout, valida el contrato y normaliza números e históricos. |
| `js/catalog.js` | Define los Ejes Rectores, Ejes Generales y 40 programas disponibles sin depender de la API. |
| `js/config.js` | Define la URL base de la API externa consumida por el navegador. |
| `js/state.js` | Crea el estado principal, restaura rutas y administra la expansión contextual del sidebar. |
| `js/data.js` | Contiene la fuente demostrativa utilizada por la API incluida en este repositorio. |
| `js/utils/collections.js` | Agrupa programas e indicadores y calcula promedios de avance utilizados por las tarjetas jerárquicas. |
| `js/utils/csv.js` | Genera la descarga CSV de las series históricas y nombres de archivo seguros. |
| `js/utils/format.js` | Escapa HTML, normaliza texto y formatea valores y porcentajes. |
| `js/utils/indicatorMetrics.js` | Centraliza el avance anual, avance hacia Meta 2027, normalización de nulos y semáforo. |
| `js/utils/reportPackages.js` | Selecciona históricos exportables, agrega CSV a archivos ZIP y genera nombres de paquete. |
| `js/utils/theme.js` | Define y asigna los cinco temas de color correspondientes a los Ejes Rectores. |
| `js/views/sidebar.js` | Renderiza el árbol de Ejes Rectores, Ejes Generales y programas. |
| `server/app.js` | Configura Express, compresión, caché de estáticos, frontend y rutas REST. |
| `server/index.js` | Valida `PORT` e inicia Express en el puerto `3210` por defecto. |
| `server/routes/programas.routes.js` | Expone consultas de programas e indicadores por número de programa. |
| `server/routes/indicadores.routes.js` | Expone consultas generales y específicas de indicadores e históricos. |
| `server/services/programRepository.js` | Precalcula el catálogo y ofrece índices por programa e indicador para las rutas locales. |
| `test/*.test.js` | Verifica métricas, contrato de API, estado, repositorio, servidor y compresión. |
| `analisis-diseno.json` | Conserva información de análisis y decisiones previas del sistema visual. |
| `ESTRUCTURA_PROYECTO.md` | Documenta la arquitectura, responsabilidades, navegación y puntos de extensión actuales. |

## Arquitectura de ejecución

```mermaid
flowchart LR
    U["Navegador"] -->|"Abre http://localhost:3210"| W["Servidor web Express"]
    W --> H["index.html, CSS y JavaScript"]
    H --> A["app.js"]
    C["js/catalog.js"] -->|"Ejes y programas"| A
    F["js/config.js"] -->|"URL base"| A
    A -->|"GET /api/indicadores"| E["API externa en Render"]
    E -->|"Indicadores con programaNumero"| A
    A --> V["Interfaz dinámica SIRA"]

    C --> D["js/data.js"]
    D --> R["programRepository.js"]
    M["utils/indicatorMetrics.js"] --> R
    R --> L["API REST local demostrativa"]
    W --> L
```

### Servidor de la aplicación

`server/index.js` utiliza el puerto definido en `PORT` o `3210` de forma predeterminada. `server/app.js` se encarga de:

- Servir `index.html`.
- Servir las carpetas `/css` y `/js`.
- Exponer un endpoint de salud.
- Registrar las rutas REST incluidas en el repositorio.
- Comprimir respuestas HTTP y cachear recursos estáticos durante una hora.

### API de datos

El frontend consume `GET https://indicadores-api-pruebas.onrender.com/api/indicadores`. Cada indicador incluye `programaNumero`, utilizado para asociarlo con el catálogo estático. El servidor local conserva las siguientes rutas demostrativas y de pruebas:

```http
GET http://localhost:3210/api/health
GET http://localhost:3210/api/programas
GET http://localhost:3210/api/programas/:numero
GET http://localhost:3210/api/programas/:numero/indicadores
GET http://localhost:3210/api/indicadores
GET http://localhost:3210/api/indicadores/:id
GET http://localhost:3210/api/indicadores/:id/historico
```

## Navegación

La navegación primaria contiene cuatro secciones estables:

```text
Inicio | Programas | Indicadores | Reportes
```

- Inicio presenta los cinco Ejes Rectores; al seleccionar uno, abre su fila dentro de Programas.
- Programas presenta una fila por Eje Rector y sus 13 Ejes Generales con el mismo degradado temático de Inicio.
- Indicadores permite seleccionar cualquiera de los 40 programas.
- Reportes genera por programa un ZIP de fichas técnicas y otro ZIP con un CSV histórico por indicador.

Programas muestra los cinco encabezados de Eje Rector cerrados. Cada encabezado incluye una flecha y funciona como acordeón: solo un Rector puede permanecer abierto. Dentro de este, solo un Eje General puede permanecer desplegado; sus tarjetas se colocan en una columna izquierda y sus programas aparecen a la derecha. Al elegir un Rector desde Inicio, Programas abre únicamente esa agrupación. Al seleccionar un programa, la aplicación activa Indicadores y abre su tabla.

El programa seleccionado se conserva al cambiar entre las cuatro secciones. Indicadores y Reportes comparten el mismo selector y muestran siempre el mismo valor; Inicio y Programas conservan la selección en segundo plano sin alterar sus vistas iniciales. La opción vacía del selector elimina explícitamente esta selección compartida.

### Recorrido de Inicio

```text
Inicio
└── Eje Rector → Programas
    └── Eje General expandido
        └── Programa → Indicadores
            └── Indicador
                └── Ficha técnica
                    ├── Comparación anual
                    └── Histórico
```

El historial del navegador se sincroniza mediante `pushState`, `replaceState` y el evento `popstate`. Esto permite usar Atrás y Adelante sin perder el nivel jerárquico seleccionado.

## Flujo de inicialización

1. Express sirve `index.html` desde `http://localhost:3210`.
2. `index.html` carga `js/app.js` como módulo.
3. `app.js` crea los 40 programas desde `js/catalog.js`, con arreglos de indicadores vacíos.
4. Se construyen el mapa de temas y el estado inicial, y se renderiza inmediatamente toda la navegación.
5. `api.js` consulta la API externa definida en `js/config.js` con un timeout de 10 segundos, valida la respuesta y ordena los históricos.
6. Los indicadores se agrupan por `programaNumero` y se incorporan a los programas correspondientes.
7. Si la API falla, el catálogo continúa navegable y la interfaz comunica que los indicadores no están disponibles.

La interfaz ya no contiene buscador ni tarjetas de resumen global.

## Estado principal

`createAppState()` genera la estructura actual:

```js
{
    activeSection: 'inicio',
    viewLevel: 'rectores',
    selectedRector: null,
    selectedGeneral: null,
    selectedProgramId: null,
    expandedProgramRector: null,
    expandedIndicatorId: null,
    fichaChartModes: {},
    fichaAnnualYears: {},
    filteredPrograms: [],
    expandedSidebarRectors: Set,
    expandedSidebarGenerals: Set,
    sidebarOpen: false,
    sidebarCompact: false
}
```

`filteredPrograms` conserva actualmente una copia completa de los programas cargados. El nombre se mantiene en el estado, aunque ya no existe filtrado por búsqueda.

`activateSection()` cambia la vista primaria sin borrar `selectedProgramId`. Al entrar en Indicadores o Reportes reconstruye `selectedRector` y `selectedGeneral` desde el catálogo; al entrar en Inicio o Programas limpia únicamente ese contexto visual.

`expandedProgramRector` conserva el único Rector abierto en Programas. Un valor `null` representa los cinco encabezados cerrados y la selección se incluye en el historial del navegador.

Al seleccionar un programa, `revealProgramInSidebar()` cierra las ramas previamente abiertas y expande únicamente su Eje Rector y Eje General. Los programas de la ruta seleccionada permanecen visibles y el programa activo se resalta.

## Modelo de datos

### Programa

```js
{
    ejeRector: String,
    ejeGeneral: String,
    numero: Number,
    nombre: String,
    indicadores: Indicator[]
}
```

Los cuatro primeros campos provienen de `js/catalog.js`. `indicadores` se agrega en tiempo de ejecución y permanece vacío cuando una consulta exitosa no devuelve registros para el programa.

### Indicador

```js
{
    id: String,
    programaNumero: Number,
    nombre: String,
    descripcion: String,
    formula: String,
    observacion: String,
    sentido: 'Ascendente' | 'Descendente' | 'Constante',
    unidad: String,
    lineaBase: Number,
    metaAnual: Number,
    meta2027: Number,
    resultadoAnual: Number | null,
    avanceProgramado: Number | null,
    avanceMeta: Number | null,
    semaforo: 'green' | 'yellow' | 'red' | 'gray',
    historico: HistoricalPoint[]
}
```

### Punto histórico

```js
{
    anio: Number,
    programado: Number,
    resultado: Number,
    tipo: 'base' | undefined
}
```

## Renderizado de la interfaz

| Función | Vista o responsabilidad |
| --- | --- |
| `renderAll()` | Coordina navegación primaria, sidebar y contenido principal. |
| `renderPrimaryNavigation()` | Marca la sección primaria activa. |
| `renderProgramSidebar()` | Inserta el árbol jerárquico generado por `views/sidebar.js`. |
| `renderMainContent()` | Selecciona el renderer correspondiente al nivel actual. |
| `renderRectores()` | Genera las tarjetas de los cinco Ejes Rectores. |
| `renderGeneralDirectory()` | Genera las cinco filas de Rectores y coordina la expansión inline. |
| `renderRectorProgramGroup()` | Genera una fila de Ejes Generales y su panel lateral. |
| `renderInlineProgramPanel()` | Muestra los programas a la derecha del Eje General activo. |
| `renderProgramPicker()` | Genera el selector compartido por Indicadores y Reportes. |
| `renderIndicadores()` | Genera la tabla técnica de indicadores. |
| `renderReportes()` | Presenta los dos paquetes ZIP disponibles para un programa. |
| `indicatorRow()` | Muestra nombre, último avance, año y cumplimiento respecto a Meta 2027. |
| `buildFicha()` | Construye la ficha expandible y su resumen técnico. |
| `renderAnnualChart()` | Compara resultado anterior, programado y resultado del ejercicio. |
| `renderHistoricChart()` | Traza las series históricas y muestra su descarga CSV cuando existen datos. |

La tabla de indicadores utiliza tres columnas y no requiere desplazamiento lateral:

Las fichas se construyen bajo demanda. Antes de abrir un indicador no se generan sus campos ni gráficas ocultas.

1. Indicador.
2. Último avance reportado, con año y valor.
3. Meta 2027, expresada como porcentaje y barra de avance.

## Eventos y acciones

La aplicación utiliza delegación de eventos mediante atributos `data-action`.

| Acción | Comportamiento |
| --- | --- |
| `select-section` | Cambia de sección conservando el programa seleccionado. |
| `select-rector` | Activa Programas y desplaza la vista hasta la fila del Eje Rector. |
| `toggle-program-rector` | Abre o cierra una agrupación y garantiza que solo exista un Rector desplegado. |
| `select-general` | Abre o cierra inline los programas del Eje General. |
| `select-program` | Activa Indicadores, abre el programa y revela su ruta en el sidebar. |
| `select-program-picker` | Cambia el programa mostrado en Indicadores o Reportes. |
| `toggle-ficha` | Abre o cierra la ficha de un indicador. |
| `chart-mode` | Alterna entre gráfica anual e histórica. |
| `annual-year` | Cambia el ejercicio mostrado en la comparación anual. |
| `download-ficha` | Descarga la ficha XLSX oficial o genera una alternativa local en HTML. |
| `download-history-csv` | Descarga Año, Programado y Resultado del histórico en un CSV UTF-16LE compatible con Excel. |
| `download-program-package` | Genera el ZIP de fichas o el ZIP de históricos CSV del programa. |
| `toggle-sidebar-rector` | Expande o contrae un Eje Rector en el sidebar. |
| `toggle-sidebar-general` | Expande o contrae un Eje General. |
| `toggle-sidebar-compact` | Reduce o expande el ancho del sidebar en escritorio. |
| `close-sidebar` | Cierra el drawer lateral en pantallas pequeñas. |

La tecla `Escape` cierra el drawer móvil. Las filas de indicadores también responden a `Enter` y barra espaciadora.

## Organización visual

### Identidad general SIRA

La identidad general utiliza los siguientes colores:

| Token | Color |
| --- | --- |
| Azul principal | `#1A87BA` |
| Azul profundo | `#1E678F` |
| Azul marino del header | `#123D55` |
| Naranja principal | `#E66023` |
| Rojo anaranjado | `#D1361F` |
| Gris grafito | `#425464` |
| Azul claro | `#D6E6EE` |
| Naranja claro | `#F3DED9` |
| Fondo general | `#EEF5F8` |

El header tiene una altura aproximada de `72px`. Inmediatamente debajo se muestra una barra institucional estática naranja-azul de `6px`, idéntica a la barra superior del footer. La navegación principal aparece a continuación sobre fondo blanco. El footer utiliza gris grafito e información institucional.

### Colores de Ejes Rectores

Los cinco temas definidos en `js/utils/theme.js` son dorado, azul, verde, rosa y morado. Se reservan para clasificar Ejes Rectores, programas, indicadores, estados activos, barras y series contextuales. No se utilizan como decoración general del header o footer.

Los componentes reciben el tema activo mediante variables CSS locales:

```text
--theme-bg
--theme-color
--theme-light
--theme-text
--theme-border
```

### Distribución responsive

- El sidebar permanece temporalmente oculto mediante la clase `sidebar-hidden` en `<body>` y el workspace utiliza una sola columna.
- La estructura, el estado y los controles del sidebar se conservan para reactivarlo eliminando esa clase.
- Las fichas técnicas cambian de dos columnas a una.
- Las gráficas conservan un ancho mínimo y permiten desplazamiento interno cuando la pantalla es estrecha.
- La tabla de indicadores mantiene tres columnas y ajusta proporciones y padding en móvil.
- Header, navegación y footer reducen espaciado y tipografía en pantallas pequeñas.
- La navegación primaria permite desplazamiento horizontal y los paneles de descargas pasan de dos columnas a una.

## Ejecución local

Instalar dependencias e iniciar el servidor de esta aplicación:

```powershell
npm install
npm start
```

Luego abrir:

```text
http://localhost:3210
```

Para cambiar el puerto del servidor de esta aplicación en PowerShell:

```powershell
$env:PORT=otro_puerto
npm start
```

## Puntos de extensión

- Cambiar la URL externa desde `js/config.js`; si cambia el contrato, actualizar el adaptador de `js/api.js` conservando `programaNumero` como llave de relación.
- Actualizar `js/catalog.js` cuando cambie la estructura institucional de Ejes Rectores, Ejes Generales o programas.
- Reemplazar `js/data.js` por una fuente persistente para las rutas locales.
- Agregar campos del indicador y mostrarlos desde `buildFicha()`.
- Incorporar vistas nuevas en el mapa de renderizadores de `renderMainContent()`.
- Agregar acciones declarativas mediante nuevos valores de `data-action`.
- Integrar el logotipo oficial SIRA en el espacio de identidad del header y footer.
- Modificar la identidad general desde los tokens definidos al inicio de `css/styles.css`.

## Validaciones

```powershell
npm test
npm run check
npm audit --omit=dev
```

`npm run check` valida la sintaxis de los puntos de entrada y ejecuta todas las pruebas con `node:test`.

La fuente demostrativa incluida contiene actualmente 40 programas, 125 indicadores, 5 Ejes Rectores y 13 Ejes Generales.
