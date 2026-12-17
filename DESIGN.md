---
name: SIRA
description: Observatorio público de programas, metas y resultados de Nayarit.
colors:
  institutional-navy: "#123D55"
  sira-blue: "#1A87BA"
  sira-blue-deep: "#1E678F"
  sira-orange: "#E66023"
  orange-text: "#B63B0C"
  canvas: "#EEF5F8"
  surface: "#FFFFFF"
  ink: "#0F172A"
  secondary-ink: "#425464"
  border: "#E2E8F0"
typography:
  display:
    fontFamily: "Montserrat, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "clamp(2.5rem, 4.1vw, 3.75rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.04em"
  body:
    fontFamily: "Montserrat, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.65
  label:
    fontFamily: "Montserrat, -apple-system, BlinkMacSystemFont, sans-serif"
    fontSize: "0.72rem"
    fontWeight: 680
    lineHeight: 1.4
  icons:
    fontFamily: "Material Symbols Outlined"
    fontSize: "24px"
    fontWeight: 400
    lineHeight: 1
rounded:
  sm: "6px"
  md: "10px"
  lg: "14px"
  surface: "16px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "48px"
components:
  button-primary:
    backgroundColor: "{colors.sira-blue-deep}"
    textColor: "{colors.surface}"
    rounded: "{rounded.md}"
    height: "44px"
    padding: "10px 18px"
  card:
    backgroundColor: "{colors.surface}"
    textColor: "{colors.ink}"
    rounded: "{rounded.lg}"
    padding: "24px"
---

# Design System: SIRA

## Overview

**Creative North Star: "Observatorio público de resultados"**

SIRA se comporta como una publicación institucional que también es una herramienta operativa. La portada explica y orienta; las rutas internas reducen la expresión para priorizar búsqueda, comparación, lectura de datos y descarga. La identidad se reconoce por campos amplios en azul marino, acentos naranjas escasos y una interfaz de datos precisa.

**Key Characteristics:**
- Institucional sin rigidez burocrática.
- Datos y producto real antes que decoración.
- Superficies planas, bordes exactos y profundidad ambiental puntual.
- Jerarquía tipográfica amplia en portada y compacta en operación.

## Colors

El azul marino sostiene la identidad y las superficies inversas; el azul SIRA expresa interacción y el naranja marca orientación, nunca grandes masas de contenido.

### Primary
- **Azul institucional profundo** (`#123D55`): encabezado, pie y bandas públicas.
- **Azul SIRA** (`#1A87BA`): interacción, foco y series de resultados.
- **Azul operativo** (`#1E678F`): botones primarios y texto de acción.

### Secondary
- **Naranja de dirección** (`#E66023`): reglas, gráficos y marcas grandes.
- **Naranja de lectura** (`#B63B0C` en claro, `#FF7A3D` en oscuro): etiquetas pequeñas con contraste accesible.

### Neutral
- **Lienzo público** (`#EEF5F8`): fondo claro general.
- **Superficie de lectura** (`#FFFFFF`): ventanas, tarjetas y controles.
- **Tinta principal** (`#0F172A`): lectura y datos.
- **Tinta secundaria** (`#425464`): apoyo y metadatos.
- **Línea estructural** (`#E2E8F0`): separación sin exceso de contenedores.

**Regla de acento escaso.** El naranja orienta la mirada; no reemplaza al azul como color de interacción ni se usa como texto pequeño sin su token de contraste.

## Typography

**Display Font:** Montserrat con fallback de sistema.  
**Body Font:** Montserrat con fallback de sistema.
**Icon Font:** Material Symbols Outlined (Google Fonts) únicamente para iconos funcionales; nunca sustituye texto de lectura.

Montserrat es un compromiso de marca. La personalidad proviene de contraste de escala, pesos moderados y tracking controlado, no de mezclar familias.

### Hierarchy
- **Display** (600, `clamp(2.5rem, 4.1vw, 3.75rem)`, 1.08): primer nivel de lectura del home en escritorio, por encima del directorio. En teléfono conserva peso 560 y `clamp(1.5rem, 6.4vw, 1.875rem)` para mantener visibles los accesos.
- **Headline** (560-680, 1.75-2.5rem): secciones públicas; el directorio usa 1.25-1.5rem y peso 600 en escritorio, con menor énfasis que el título principal. Las opciones usan 1rem y peso 650; sus descripciones, 0.8125rem. En móvil conserva la escala anterior del directorio.
- **Title** (600-720, 1-1.5rem): rutas, programas y paneles.
- **Body** (400-550, 1rem, 1.55-1.7): explicación; medida objetivo de 65-75 caracteres.
- **Label** (650-780, 0.64-0.78rem): metadatos, estados y encabezados de tabla; mayúsculas solo cuando expresan navegación o clasificación.

## Layout

El contenedor máximo es `1360px`, con gutters fluidos de `20-56px` y `16px` en teléfono. El home equilibra propósito y consulta en dos columnas iguales: el título lidera la lectura y el directorio conserva los cuatro accesos en el primer viewport. En escritorio el directorio se limita a `620px`, se alinea a la derecha y usa filas de al menos `72px`. El directorio toma la paleta de la referencia: fondo azul muy tenue (48% de `--sira-blue-soft` sobre `--bg-surface`), lista blanca (`--bg-surface`), texto azul marino (`--heading-color`) y flechas naranjas (`--sira-orange-text`). En oscuro combina `--bg-elevated` con `--bg-surface`. Los separadores usan `--border`, las descripciones `--text-secondary` y el hover `--accent-text`, con adaptación automática al tema. En móvil apila texto antes de las cuatro opciones, con filas de al menos `56px`; las descripciones de cada ruta se reservan para tablet y escritorio. La sección de resultados usa altura natural y contiene el enlace a metodología.

Las vistas operativas conservan altura natural. Directorios y tarjetas pasan de cinco o tres columnas a una; las tablas de indicadores se transforman en tarjetas de datos a `768px` sin cambiar el orden semántico. La navegación móvil es horizontal, lleva el elemento activo a la vista y muestra una señal de continuidad en el borde.

## Elevation & Depth

El sistema es plano por defecto. Los bordes y los cambios tonales organizan la mayoría de las superficies. Las sombras amplias y suaves se reservan para la ventana de producto del hero, paneles principales y elevación de hover; nunca se combina una sombra fuerte con un borde decorativo.

## Shapes

Los controles usan radios de `10px`; las tarjetas operativas, `14-16px`; la composición de producto de la portada puede llegar a `28px`. Los pills se reservan para periodos y estados. Las líneas son de un píxel, excepto las reglas de identidad y progreso que comunican estructura o valor.

## Components

### Buttons
- **Primary:** azul operativo, texto blanco, altura mínima de `44px`, radio de `10px`.
- **Hover / Focus:** elevación de `1px`, transición de `140-200ms` con ease-out fuerte y anillo de foco visible.
- **Press:** escala `0.97` solo como respuesta inmediata.

### Cards / Containers
- **Corner Style:** `14-16px` en superficies operativas.
- **Background:** superficie o fondo sutil según jerarquía.
- **Shadow Strategy:** planas en reposo; elevación ambiental solo en interacción o panel principal.
- **Border:** una línea estructural; no añadir una segunda señal de profundidad.

### Inputs / Fields
- **Style:** fondo de control, borde accesible, altura mínima de `48px`, radio de `10px`.
- **Focus:** anillo azul de tres píxeles con offset.
- **Error / Disabled:** tokens semánticos; nunca solo color.

### Navigation
- Encabezado azul marino de `72px`, navegación de `44px` sin relleno vertical adicional, indicador naranja para el destino activo y enlaces reales que funcionan sin JavaScript. En móvil el contenido se desplaza horizontalmente sin solaparse.

### Indicator Rows
- En escritorio permanecen como tabla. En móvil cada fila es una tarjeta con nombre, último resultado y avance Meta 2027; la ficha expandida conserva gráficos, campos y descargas dentro del mismo flujo.
- El nombre hereda Montserrat, tamaño y peso de su celda. Toda la fila responde a un clic y el botón del nombre mantiene la interacción nativa de teclado.
- La tabla usa altura natural con un máximo de `min(72svh, 760px)` y scroll vertical. No se impone una altura fija que deje espacio vacío al final; los encabezados se mantienen visibles. La fecha de reporte no se muestra en la fila.

### Gráfica histórica
- Es la única gráfica del detalle: barras naranjas para metas programadas y línea con el color del eje rector para resultados, incluida su adaptación al tema oscuro.
- Montserrat heredada también en ejes, leyenda y tooltip; leyenda de `12px`/650, cuadrícula `--border`, puntos con `--chart-point-border` y respeto de movimiento reducido.
- Superficie `--bg-surface`, radio `16px` y sombra ambiental tenue. El contenedor de campos no añade otra tarjeta alrededor de la gráfica.
- Canvas fluido sin ancho mínimo forzado ni barras propias de desplazamiento. La alternativa tabular para lectores de pantalla se recorta mediante un contenedor `.sr-only`, no aplicando esa clase directamente al elemento `table`.
- Cambiar el periodo del resumen actualiza únicamente los KPI y mantiene el canvas, la instancia y los datos de la histórica.

## Do's and Don'ts

### Do:
- **Do** usar interfaz y datos reales de SIRA como material visual.
- **Do** preservar rutas, estados de carga, errores, vacíos, temas y navegación por teclado.
- **Do** usar `transform` y `opacity` para movimiento; mantener UI frecuente por debajo de `300ms`.
- **Do** validar contraste en claro y oscuro, especialmente en colores por eje rector.

### Don't:
- **Don't** inventar indicadores, cifras, testimonios, instituciones o impacto.
- **Don't** añadir gradientes decorativos, vidrio, icon cards genéricas o una segunda familia tipográfica.
- **Don't** usar `transition: all`, `ease-in`, entradas desde `scale(0)` ni revelado repetido en cada sección.
- **Don't** forzar las vistas operativas a una altura de pantalla de marketing.
