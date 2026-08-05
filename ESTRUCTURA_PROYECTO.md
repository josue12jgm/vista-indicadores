# Estructura del proyecto

## Descripción general

SIRA es una interfaz de seguimiento de indicadores de programas derivados del Plan Estatal de Desarrollo 2021-2027. El proyecto utiliza HTML, CSS y JavaScript nativo en el frontend y Express para servir la aplicación. El repositorio conserva una API REST local demostrativa y un proxy controlado hacia el servicio oficial SIRA.

La aplicación se sirve en `http://localhost:3210`. La jerarquía visible proviene del listado oficial cuando está disponible y utiliza el catálogo JavaScript actualizado como respaldo. El navegador consulta programas, indicadores y fichas mediante rutas relativas del mismo origen.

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
│   ├── base.css
│   ├── sidebar.css
│   ├── styles.css
│   ├── tokens.css
│   └── components/
│       └── reports.css
├── js/
│   ├── app.js
│   ├── api.js
│   ├── catalog.js
│   ├── config.js
│   ├── data.js
│   ├── state.js
│   ├── components/
│   │   ├── annualChart.js
│   │   └── historicChart.js
│   ├── controllers/
│   │   ├── indicatorController.js
│   │   └── reportController.js
│   ├── services/
│   │   ├── downloadService.js
│   │   ├── fichaService.js
│   │   └── reportPackageService.js
│   ├── utils/
│   │   ├── collections.js
│   │   ├── csv.js
│   │   ├── format.js
│   │   ├── indicatorMetrics.js
│   │   ├── reportPackages.js
│   │   └── theme.js
│   └── views/
│       ├── indicators.js
│       ├── programs.js
│       ├── reports.js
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
    ├── services.test.js
    ├── state.test.js
    └── views.test.js
```

## Responsabilidad de cada archivo

| Archivo | Responsabilidad |
| --- | --- |
| `package.json` | Define scripts de ejecución y verificación, la versión mínima de Node y las dependencias. |
| `index.html` | Define el header SIRA, las barras de identidad, la navegación principal, el sidebar, el área principal y el footer institucional. Carga Chart.js, JSZip y `js/app.js`. |
| `css/tokens.css` | Centraliza colores, sombras, radios y transiciones del sistema visual. |
| `css/base.css` | Define reset, tipografía, fondo y barras de desplazamiento. |
| `css/styles.css` | Contiene layout, navegación, tarjetas, tabla, fichas, gráficas, footer y reglas responsive. |
| `css/sidebar.css` | Define la navegación lateral jerárquica, su modo compacto y el drawer móvil. |
| `css/components/reports.css` | Contiene únicamente la presentación del centro de descargas y sus botones. |
| `js/app.js` | Inicializa la aplicación, coordina estado, navegación, eventos y montaje de views. |
| `js/api.js` | Consulta la API configurada con timeout, valida el contrato y normaliza números e históricos. |
| `js/catalog.js` | Mantiene el respaldo de 5 Ejes Rectores, 13 Ejes Generales y 40 programas, y alimenta la API local demostrativa. |
| `js/config.js` | Define la ruta base relativa consumida por el navegador. |
| `js/state.js` | Crea el estado principal, restaura rutas y administra la expansión contextual del sidebar. |
| `js/data.js` | Contiene la fuente demostrativa utilizada por la API incluida en este repositorio. |
| `js/components/annualChart.js` | Administra la gráfica horizontal de comparación anual en Chart.js. |
| `js/components/historicChart.js` | Administra el montaje, actualización y destrucción de la gráfica histórica en Chart.js. |
| `js/controllers/indicatorController.js` | Coordina las descargas individuales, la alerta de ficha ausente y los históricos CSV. |
| `js/controllers/reportController.js` | Coordina el estado y las interacciones de los paquetes ZIP. |
| `js/services/downloadService.js` | Centraliza la descarga en navegador de objetos `Blob`. |
| `js/services/fichaService.js` | Obtiene fichas oficiales y genera la alternativa HTML local. |
| `js/services/programCache.js` | Conserva durante una hora la última carga válida y descarta datos persistidos vencidos o incompatibles. |
| `js/services/reportPackageService.js` | Construye paquetes ZIP con fichas oficiales descargadas correctamente o históricos CSV. |
| `js/utils/collections.js` | Agrupa programas e indicadores y calcula promedios de avance utilizados por las tarjetas jerárquicas. |
| `js/utils/csv.js` | Genera la descarga CSV de las series históricas y nombres de archivo seguros. |
| `js/utils/format.js` | Escapa HTML, normaliza texto y formatea valores y porcentajes. |
| `js/utils/indicatorMetrics.js` | Centraliza el avance anual, avance hacia Meta 2027, normalización de nulos y semáforo. |
| `js/utils/reportPackages.js` | Selecciona históricos y fichas oficiales exportables, agrega CSV y genera nombres de paquete. |
| `js/utils/theme.js` | Define y asigna los cinco temas de color correspondientes a los Ejes Rectores. |
| `js/views/programs.js` | Renderiza Inicio, el directorio de Programas y el selector compartido. |
| `js/views/indicators.js` | Renderiza tabla, ficha, KPI y marcado de las gráficas de Indicadores. |
| `js/views/methodology.js` | Renderiza la referencia técnica de cumplimiento anual y avance hacia Meta 2027. |
| `js/views/reports.js` | Renderiza los dos paquetes de descarga de un programa. |
| `js/views/sidebar.js` | Renderiza el árbol de Ejes Rectores, Ejes Generales y programas. |
| `server/app.js` | Configura Express, compresión, caché de estáticos, frontend y rutas REST. |
| `server/index.js` | Valida `PORT` e inicia Express en el puerto `3210` por defecto. |
| `server/routes/consulta.routes.js` | Reenvía de forma controlada programas, indicadores y fichas desde el servicio SIRA. |
| `server/routes/programas.routes.js` | Expone consultas de programas e indicadores por número de programa. |
| `server/routes/indicadores.routes.js` | Expone consultas generales y específicas de indicadores e históricos. |
| `server/services/programRepository.js` | Precalcula el catálogo y ofrece índices por programa e indicador para las rutas locales. |
| `test/*.test.js` | Verifica métricas, API, estado, repositorio, servidor, services y views puras. |
| `analisis-diseno.json` | Conserva información de análisis y decisiones previas del sistema visual. |
| `ESTRUCTURA_PROYECTO.md` | Documenta la arquitectura, responsabilidades, navegación y puntos de extensión actuales. |

## Arquitectura de ejecución

```mermaid
flowchart LR
    U["Navegador"] -->|"Abre http://localhost:3210"| W["Servidor web Express"]
    W --> H["index.html, CSS y JavaScript"]
    H --> A["app.js"]
    C["js/catalog.js"] -->|"Respaldo local"| A
    F["js/config.js"] -->|"Mismo origen"| A
    A -->|"GET /api/consulta/..."| P["Proxy Express"]
    P -->|"Caché 5 min"| E["sira.iplanay.gob.mx"]
    E -->|"Respuestas con data"| P
    A --> CT["Controllers"]
    CT --> S["Services"]
    A --> V["Views puras"]
    V --> UI["Interfaz dinámica SIRA"]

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
- Reenviar las consultas de producción a SIRA sin exponer un proxy abierto.
- Cachear respuestas del upstream durante un minuto y deduplicar solicitudes simultáneas.
- Comprimir respuestas HTTP y cachear recursos estáticos durante una hora.

### API de datos

El frontend consume `GET /api/consulta/programas` y después `GET /api/consulta/programa/:numero/indicadores` para cada programa con indicadores. El adaptador asigna `programaNumero` usando el contexto de la segunda ruta. Express reenvía esas rutas al servicio configurado por `SIRA_API_BASE_URL`. El servidor local conserva además las siguientes rutas demostrativas y de pruebas:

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
Inicio | Programas | Indicadores | Descargas
```

- Inicio presenta los cinco Ejes Rectores; al seleccionar uno, Programas muestra únicamente sus Ejes Generales.
- Programas presenta los 13 Ejes Generales y sus 40 programas agrupados por Rector, aunque no tengan indicadores.
- Indicadores y Descargas limitan sus selectores a los programas que devolvieron indicadores.
- Descargas genera por programa un ZIP con las fichas oficiales disponibles en la API y otro ZIP con un CSV histórico por indicador.
- Metodología es una vista contextual independiente, accesible debajo de la tabla de Indicadores y sin botón en la navegación primaria.

Programas muestra todos los grupos de Ejes Generales o solo el grupo del Rector seleccionado. Dentro del grupo, solo un Eje General puede permanecer desplegado; sus tarjetas se colocan en una columna izquierda y sus programas aparecen a la derecha. Cuando existe un filtro por Rector, la acción "Mostrar todos los Ejes Generales" restablece el directorio completo. Al seleccionar un programa, la aplicación activa Indicadores y abre su tabla.

El programa seleccionado se conserva al cambiar entre las cuatro secciones. Indicadores y Descargas comparten el mismo selector y muestran siempre el mismo valor. Al entrar en Programas, se abre el Eje General correspondiente y se resalta el programa seleccionado; la opción vacía del selector elimina explícitamente esta selección compartida.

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

El historial del navegador se sincroniza mediante `pushState`, `replaceState` y el evento `popstate`. La URL conserva `seccion`, `programa`, `indicador`, `rector` y `general` según el contenido visible. Esto permite recargar, compartir enlaces y usar Atrás o Adelante sin perder la sección, el programa, el Eje General abierto o el indicador expandido.

```text
?seccion=indicadores&programa=38&indicador=4
?seccion=descargas&programa=38
?seccion=metodologia
```

Los parámetros se conservan durante la carga inicial y se validan cuando llega el listado oficial. Un indicador inexistente se elimina de la ruta sin descartar su programa; un programa inexistente conserva la sección y muestra su selector hasta que termina la validación.

## Flujo de inicialización

1. Express sirve `index.html` desde `http://localhost:3210`.
2. `index.html` carga `js/app.js` como módulo.
3. `app.js` restaura una caché completa válida o crea el respaldo de 40 programas desde `js/catalog.js`.
4. La ruta se restaura desde `window.location.search` sin descartar programas mientras la fuente oficial sigue cargando.
5. `api.js` consulta el listado oficial completo mediante el proxy, con un timeout de 10 segundos.
6. Los indicadores de cada programa se solicitan en paralelo y se normalizan al modelo interno.
7. Los programas oficiales reemplazan el respaldo local y se guardan durante una hora en la caché del navegador.
8. La ruta se reconcilia con los indicadores cargados y se descartan identificadores inexistentes.
9. Los selectores omiten programas sin indicadores, pero la navegación estructural conserva los 40 programas.
10. Si la actualización falla, se conserva la caché válida; sin caché, el catálogo de respaldo continúa navegable.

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

`activateSection()` cambia la vista primaria sin borrar `selectedProgramId` entre Inicio, Programas, Indicadores y Descargas. Al entrar en Indicadores, Descargas o Programas reconstruye `selectedRector` y `selectedGeneral` desde el catálogo; en Programas también abre la agrupación correspondiente. Al entrar en Inicio limpia únicamente ese contexto visual. Metodología es una vista genérica y elimina programa, indicador, Rector y Eje General de su estado y URL. La ruta histórica `reportes` se acepta como alias de entrada y se normaliza a `descargas`.

`expandedProgramRector` conserva el Rector activo en Programas. Un valor `null` representa el directorio completo y la selección se incluye en el historial del navegador.

Al seleccionar un programa, `revealProgramInSidebar()` cierra las ramas previamente abiertas y expande únicamente su Eje Rector y Eje General. Los programas de la ruta seleccionada permanecen visibles y el programa activo se resalta.

## Modelo de datos

### Programa

```js
{
    ejeRector: String,
    ejeGeneral: String,
    numero: Number,
    nombre: String,
    numeroIndicadores: Number,
    indicadores: Indicator[]
}
```

`ejeRector`, `ejeGeneral`, `numero`, `nombre` y `numeroIndicadores` provienen de la API oficial cuando está disponible. `js/catalog.js` aporta esos campos únicamente como respaldo local. Los programas con un arreglo vacío permanecen en Inicio, Programas y el sidebar, pero no aparecen como opciones normales en los selectores de Indicadores y Descargas.

### Indicador

```js
{
    id: String,
    programaNumero: Number,
    nombre: String,
    objetivoEspecifico: String,
    descripcion: String,
    formula: String,
    observacion: String,
    sentido: 'Ascendente' | 'Descendente' | 'Constante',
    unidad: String,
    siglas: String | null,
    dependencia: { nombre: String, siglas: String | null } | null,
    usuarioResponsable: String,
    lineaBase: Number,
    lineaBaseAnio: Number,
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
    fechaReporte: String | null,
    tipo: 'base' | undefined
}
```

## Renderizado de la interfaz

| Módulo o función | Vista o responsabilidad |
| --- | --- |
| `renderAll()` | Coordina navegación primaria, sidebar y contenido principal. |
| `renderPrimaryNavigation()` | Marca la sección primaria activa. |
| `renderProgramSidebar()` | Inserta el árbol jerárquico generado por `views/sidebar.js`. |
| `renderMainContent()` | Selecciona el renderer correspondiente al nivel actual. |
| `views/programs.js` | Genera Inicio, las filas de Rectores, sus paneles y el selector compartido. |
| `views/indicators.js` | Genera tabla, filas, ficha, KPI y marcado anual/histórico. |
| `views/methodology.js` | Genera la vista metodológica y su navegación de regreso a Indicadores. |
| `components/historicChart.js` | Convierte el marcado histórico en una gráfica Chart.js y destruye instancias anteriores. |
| `views/reports.js` | Presenta los dos paquetes ZIP disponibles para un programa. |
| `views/sidebar.js` | Genera la navegación jerárquica lateral. |

La tabla de indicadores utiliza tres columnas y no requiere desplazamiento lateral:

Las fichas se construyen bajo demanda. Antes de abrir un indicador no se generan sus campos ni gráficas ocultas.

1. Indicador.
2. Último resultado reportado, con año y valor.
3. Avance hacia Meta 2027, expresado como porcentaje y barra.

## Eventos y acciones

La aplicación utiliza delegación de eventos mediante atributos `data-action`.

| Acción | Comportamiento |
| --- | --- |
| `select-section` | Cambia de sección conservando el programa seleccionado. |
| `select-rector` | Activa Programas y desplaza la vista hasta la fila del Eje Rector. |
| `toggle-program-rector` | Abre o cierra una agrupación y garantiza que solo exista un Rector desplegado. |
| `select-general` | Abre o cierra inline los programas del Eje General. |
| `select-program` | Activa Indicadores, abre el programa y revela su ruta en el sidebar. |
| `select-program-picker` | Cambia el programa mostrado en Indicadores o Descargas. |
| `toggle-ficha` | Abre o cierra la ficha de un indicador. |
| `chart-mode` | Alterna entre gráfica anual e histórica. |
| `annual-year` | Cambia el ejercicio mostrado en la comparación anual. |
| `download-ficha` | Descarga la ficha oficial; si la API no proporciona URL, muestra una alerta, y si la URL falla genera una alternativa local. |
| `close-missing-ficha-alert` | Cierra la alerta de ficha ausente y devuelve el foco al botón de descarga. |
| `download-history-csv` | Descarga Año, Programado y Resultado del histórico en un CSV UTF-16LE compatible con Excel. |
| `download-program-package` | Genera el ZIP solo con fichas oficiales descargadas o el ZIP de históricos CSV del programa. |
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

- Cambiar el upstream mediante `SIRA_API_BASE_URL`; si cambia el contrato, actualizar el proxy y `js/api.js`.
- Actualizar `js/catalog.js` cuando se requiera mantener sincronizado el respaldo institucional local.
- Reemplazar `js/data.js` por una fuente persistente para las rutas locales.
- Agregar campos del indicador y mostrarlos desde `views/indicators.js`.
- Incorporar vistas nuevas como módulos puros y conectarlas desde `renderMainContent()`.
- Agregar acciones declarativas mediante nuevos valores de `data-action`.
- Integrar el logotipo oficial SIRA en el espacio de identidad del header y footer.
- Modificar la identidad general desde `css/tokens.css`.

## Validaciones

```powershell
npm test
npm run check
npm audit --omit=dev
```

`npm run check` valida la sintaxis de los puntos de entrada y ejecuta todas las pruebas con `node:test`.

La fuente demostrativa incluida contiene actualmente 40 programas, 125 indicadores, 5 Ejes Rectores y 13 Ejes Generales.
