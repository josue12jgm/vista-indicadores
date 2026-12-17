# SIRA - Seguimiento de Indicadores de Programas

SIRA es una aplicación web para consultar programas e indicadores derivados del Plan Estatal de Desarrollo 2021-2027. La navegación organiza la información por Eje Rector, Eje General y Programa, y permite consultar avances, históricos, fichas técnicas y paquetes de descarga.

El frontend utiliza HTML, CSS y JavaScript nativo. Express sirve la aplicación, conserva una API REST local demostrativa y actúa como proxy del mismo origen para consultar el servicio oficial SIRA sin depender de CORS.

## Funcionalidades

- Navegación por programas sectoriales, regionales, especiales e institucionales.
- Portada institucional con accesos directos a los cuatro tipos de programa.
- Clasificación de los sectoriales por Ejes Rectores y Ejes Generales.
- Consulta de indicadores por programa.
- Resumen técnico por periodo con meta programada, resultado observado y cumplimiento anual.
- Seguimiento del avance hacia Meta 2027.
- Gráfica histórica única por indicador, con metas en barras y resultados en línea.
- Semáforo de cumplimiento anual.
- Descarga de fichas técnicas e históricos CSV.
- Generación de paquetes ZIP por programa.
- Navegación responsive para escritorio y dispositivos móviles.

## Requisitos

- Node.js 22 o superior.
- npm.
- Conexión a internet para consultar la API externa y descargar fichas oficiales.

## Instalación y ejecución

Instalar las dependencias:

```bash
npm install
```

Iniciar la aplicación:

```bash
npm start
```

La aplicación estará disponible en:

```text
http://localhost:3210
```

Para ejecutar el servidor en modo de observación:

```bash
npm run dev
```

## Pruebas y validación

Ejecutar las pruebas automatizadas:

```bash
npm test
```

Validar la sintaxis de los módulos y ejecutar toda la suite:

```bash
npm run check
```

## Conexión con la API

El navegador consulta el mismo origen donde se sirve la aplicación:

```js
export const INDICATORS_API_BASE_URL = '';
```

Durante la inicialización, `js/app.js` solicita el catálogo oficial. Los indicadores se consultan de forma diferida cuando una persona abre un programa o su sección de descargas:

```text
GET /api/consulta/programas
GET /api/consulta/programa/{numero}/indicadores
```

Express reenvía esas solicitudes a `https://sira.iplanay.gob.mx`. El upstream puede cambiarse con `SIRA_API_BASE_URL`. El proxy evita restricciones CORS en localhost y Render, valida las rutas y reutiliza respuestas exitosas durante un minuto.

`js/api.js` controla la petición HTTP y aplica las siguientes reglas:

- Envía `Accept: application/json`.
- Cancela la petición si supera 10 segundos.
- Rechaza respuestas HTTP no exitosas.
- Comprueba que la respuesta contenga un arreglo en la propiedad `data`.
- Valida identificadores, campos obligatorios y valores numéricos.
- Rechaza indicadores o años históricos repetidos.
- Convierte el contrato `snake_case` de producción al modelo interno del tablero.
- Ordena el histórico cronológicamente.
- Asocia cada indicador con el número de programa consultado.
- Omite de los selectores los programas cuya consulta no devuelve indicadores.
- Recalcula los avances y el semáforo antes de entregar los datos a las vistas.

La API es la fuente principal del catálogo, incluidos identificadores, nombres, altas, bajas y agrupaciones. `js/catalog.js` conserva una copia de respaldo para el primer render y para mantener la navegación cuando el servicio no está disponible. El nombre oficial largo `Desarrollo Regional Sostenible para el Bienestar` se presenta como `Desarrollo Regional Sostenible`.

El flujo de carga es:

```text
js/config.js
    -> rutas relativas del mismo origen
js/app.js
    -> inicialización y manejo de estado
js/api.js
    -> programas, indicadores por programa, validación y normalización
server/routes/consulta.routes.js
    -> proxy, timeout y caché compartida
js/catalog.js
    -> respaldo local de la estructura institucional
js/utils/indicatorMetrics.js
    -> avances y semáforo
Vistas
    -> presentación de resultados
```

La caché del navegador conserva el catálogo durante una hora y registra por separado cuándo se cargaron los indicadores de cada programa. Cargar un detalle no renueva la antigüedad del catálogo ni de otros programas. Si no existe caché y la API no está disponible, la estructura de respaldo continúa navegable y la interfaz muestra un aviso.

### API local demostrativa

Express también expone endpoints locales construidos con los datos demostrativos de `js/data.js`:

```text
GET /api/health
GET /api/demo/indicadores
GET /api/demo/indicadores/:id
GET /api/demo/indicadores/:id/historico
GET /api/demo/programas
GET /api/demo/programas/:numero
GET /api/demo/programas/:numero/indicadores
```

Estas rutas demostrativas se mantienen bajo el namespace explícito `/api/demo`, separado del proxy `/api/consulta`, que es el origen de datos de la interfaz principal.

## Navegación persistente

El tipo, el programa y el indicador visible se reflejan en rutas cortas:

```text
/
/sectoriales
/sectoriales/38
/sectoriales/38/4
/regionales
/especiales
/institucionales
/descargas/sectoriales/38
/metodologia
```

Al recargar, la aplicación restaura el tipo, el programa y el indicador expandido. Las referencias inexistentes se descartan sin impedir el resto de la navegación. Atrás y Adelante leen la URL como fuente de verdad. Las URLs anteriores basadas en `?seccion=...` se interpretan como sectoriales y se normalizan a la ruta canónica.

La API oficial todavía publica únicamente el catálogo sectorial. El contrato propuesto para incorporar la variable `tipo` está documentado en [`docs/API_TIPOS_PROGRAMA.md`](docs/API_TIPOS_PROGRAMA.md).

## Formato numérico

Los valores visibles utilizan el formato `es-MX`, con coma para separar miles y hasta dos posiciones decimales:

```text
146911       -> 146,911
1234567.89   -> 1,234,567.89
```

El formato se aplica en tablas, KPI, fichas y gráficas. Los años permanecen sin agrupación (`2024`) y los archivos CSV conservan valores numéricos sin separadores visuales para mantener su compatibilidad con Excel.

## Metodología de cálculo

> **Estatus metodológico:** las fórmulas descritas a continuación corresponden exactamente a la implementación técnica vigente en `js/utils/indicatorMetrics.js`. Están pendientes de validación metodológica institucional y no deben interpretarse como una metodología oficial aprobada hasta completar dicha validación.

La aplicación calcula dos avances diferentes:

1. **Avance programado o cumplimiento anual:** compara el resultado observado con la meta programada del ejercicio.
2. **Avance hacia Meta 2027:** mide el recorrido desde la línea base hasta la meta sexenal.

El semáforo se determina exclusivamente con el avance programado. No utiliza el avance hacia Meta 2027.

### Selección de datos

Antes de calcular los avances, `applyIndicatorMetrics()` determina los valores efectivos.

#### Resultado anual

Se utiliza el primer valor disponible en este orden:

1. `resultadoAnual` recibido para el indicador.
2. Resultado del último periodo histórico que tenga un dato válido.
3. `null` cuando no existe información.

Los periodos futuros sin resultado no sustituyen al último periodo efectivamente reportado.

#### Meta anual

Se utiliza el primer valor disponible en este orden:

1. `metaAnual` recibida para el indicador.
2. Valor `programado` del último periodo histórico reportado.
3. `null` cuando no existe información.

#### Base anual

Se determina con esta prioridad:

1. Resultado del periodo histórico anterior al último reportado.
2. `baseAnual` recibida para el indicador.
3. `lineaBase` del indicador.
4. `null` cuando no existe información.

Actualmente `baseAnual` se conserva en el objeto normalizado, pero no participa en el cálculo del avance programado ni se presenta directamente en la interfaz. La comparación anual utiliza `metaAnual` y `resultadoAnual`.

### Avance programado

#### Indicadores ascendentes

Un valor mayor representa un mejor desempeño:

```text
Avance programado = (Resultado anual / Meta anual) x 100
```

Ejemplo:

```text
Meta anual:      100
Resultado anual: 80
Avance:          80.0%
```

#### Indicadores descendentes

Un valor menor representa un mejor desempeño:

```text
Avance programado = (Meta anual / Resultado anual) x 100
```

Ejemplo:

```text
Meta anual:      100
Resultado anual: 80
Avance:          125.0%
```

Cuando el resultado descendente es cero y la meta no es cero, la implementación asigna `150%`, que es el límite máximo permitido.

#### Indicadores constantes

El desempeño mejora cuanto menor sea la desviación respecto a la meta programada:

```text
Avance programado =
    [1 - |Resultado anual - Meta anual| / max(|Meta anual|, 1)] x 100
```

Ejemplo:

```text
Meta anual:      100
Resultado anual: 95
Avance:          95.0%
```

### Avance hacia Meta 2027

#### Indicadores ascendentes

```text
Avance Meta 2027 =
    [(Resultado anual - Linea base) / (Meta 2027 - Linea base)] x 100
```

Ejemplo:

```text
Linea base:      50
Meta 2027:       100
Resultado anual: 80
Avance:          60.0%
```

#### Indicadores descendentes

```text
Avance Meta 2027 =
    [(Linea base - Resultado anual) / (Linea base - Meta 2027)] x 100
```

Ejemplo:

```text
Linea base:      100
Meta 2027:       50
Resultado anual: 70
Avance:          60.0%
```

#### Indicadores constantes

```text
Avance Meta 2027 =
    [1 - |Resultado anual - Linea base| / max(|Linea base|, 1)] x 100
```

Para los indicadores constantes, la implementación mide la desviación respecto a la línea base. La Meta 2027 debe estar informada para habilitar el cálculo, aunque no interviene en la expresión técnica vigente.

### Normalización de los avances

Los dos avances se normalizan antes de almacenarse:

- Los valores menores que `0%` se presentan como `0.0%`.
- Los valores mayores que `150%` se presentan como `150.0%`.
- Los valores válidos se guardan con un decimal.
- Si faltan datos indispensables, se conserva `null` y la interfaz muestra el dato como no disponible.
- El cero es un resultado válido y no se trata como ausencia de información.
- En indicadores ascendentes o descendentes, si la línea base y la meta son iguales, solo se asigna `100%` cuando el resultado también coincide; en otro caso el avance hacia la meta queda sin dato.

### Semáforo

El semáforo clasifica el avance programado o cumplimiento anual:

| Estado técnico | Etiqueta en la interfaz | Condición |
| --- | --- | ---: |
| `gray` | Sin dato | No existe un avance calculable |
| `red` | Rezago | Menor que 60% |
| `yellow` | Atención | Desde 60% y menor que 90% |
| `green` | Cumple | 90% o superior |

La clasificación se realiza con el avance anual calculado antes de presentarlo. El avance hacia Meta 2027 no modifica el color del semáforo.

## Uso real de las métricas

| Campo | Uso actual |
| --- | --- |
| `historico` ordenado | Gráficas, selección de periodos, descarga CSV y determinación del último resultado. |
| `resultadoAnual` | Último resultado reportado, resumen técnico, fichas y cálculos. |
| `metaAnual` | Cumplimiento anual, comparación anual y fichas. |
| `baseAnual` | Se conserva en los datos normalizados, pero no se consume directamente en la interfaz. |
| `avanceProgramado` | Semáforo y fichas descargables. |
| `avanceMeta` | Columna y barra de avance hacia Meta 2027 y resúmenes descargables no oficiales. |
| `semaforo` | Color y clasificación del cumplimiento anual. |

Las tarjetas de Programas, Ejes Rectores y Ejes Generales muestran conteos. El avance hacia Meta 2027 se presenta individualmente en la tabla y ficha de cada indicador.

En la tabla principal de Indicadores, la barra de la columna **Meta 2027** utiliza `avanceMeta`. Al abrir el resumen técnico de un indicador y seleccionar un periodo histórico, el cumplimiento anual y el semáforo se recalculan para ese año con su valor programado y su resultado observado.

Toda la fila abre el detalle con un solo clic; el botón del nombre también funciona con Enter o espacio. La tabla conserva desplazamiento vertical y encabezados visibles al desplegar una ficha. La gráfica se adapta al ancho disponible sin scroll propio. Cambiar el periodo solo actualiza los KPI, sin recrear la gráfica ni repetir la consulta de datos. La fecha de reporte se conserva en el modelo y la caché, pero no se muestra en la tabla.

## Archivos principales

| Archivo | Responsabilidad |
| --- | --- |
| `js/config.js` | Define la ruta base relativa utilizada por el navegador. |
| `js/app.js` | Inicializa la aplicación, carga los datos y coordina estado y vistas. |
| `js/api.js` | Consulta programas e indicadores, valida el contrato y normaliza las respuestas. |
| `js/catalog.js` | Conserva el respaldo local de la jerarquía institucional y alimenta la API demostrativa. |
| `js/state.js` | Administra el estado y convierte la navegación entre rutas internas y parámetros de URL. |
| `js/utils/indicatorMetrics.js` | Calcula avances, valores efectivos y semáforo. |
| `js/components/historicChart.js` | Configura la gráfica histórica con barras de metas y línea de resultados por eje rector. |
| `js/views/indicators.js` | Presenta la tabla, los KPI por periodo y la gráfica histórica de indicadores. |
| `js/utils/collections.js` | Agrupa programas e indicadores para las vistas. |
| `js/services/fichaService.js` | Descarga fichas oficiales o genera una alternativa local. |
| `js/services/reportPackageService.js` | Genera paquetes con las fichas oficiales descargadas correctamente o los históricos CSV. |
| `server/app.js` | Configura Express, las rutas REST y los archivos estáticos. |
| `server/routes/consulta.routes.js` | Valida y reenvía consultas a SIRA con timeout y caché de un minuto. |

La descripción detallada de la arquitectura y del resto de los archivos se encuentra en [`ESTRUCTURA_PROYECTO.md`](./ESTRUCTURA_PROYECTO.md).

## Estructura resumida

```text
.
|-- index.html
|-- css/
|-- js/
|   |-- app.js
|   |-- api.js
|   |-- catalog.js
|   |-- config.js
|   |-- state.js
|   |-- controllers/
|   |-- services/
|   |-- utils/
|   `-- views/
|-- server/
|   |-- app.js
|   |-- index.js
|   |-- routes/
|   `-- services/
|-- test/
|-- package.json
`-- ESTRUCTURA_PROYECTO.md
```

## Consideraciones para despliegue

- El navegador consume el proxy del mismo origen; la API externa no necesita habilitar CORS.
- Las URLs de `ficha_reporte` se descargan mediante un proxy restringido al almacenamiento oficial de SIRA.
- Los paquetes ZIP de fichas excluyen valores `null`, descargas fallidas y alternativas HTML locales.
- La configuración actual no envía tokens ni encabezados de autenticación.
- El upstream puede configurarse con `SIRA_API_BASE_URL`; el valor predeterminado es `https://sira.iplanay.gob.mx`.
- El puerto del servidor puede configurarse mediante la variable de entorno `PORT`; el valor predeterminado es `3210`.
- La API debe exponer `GET /api/consulta/programas` y `GET /api/consulta/programa/{numero}/indicadores` con respuestas envueltas en `data`.
