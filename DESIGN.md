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
    fontSize: "clamp(2.9rem, 5.1vw, 4.9rem)"
    fontWeight: 560
    lineHeight: 0.98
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
- **Display** (560, `clamp(2.9rem, 5.1vw, 4.9rem)`, 0.98): tesis de la portada, máximo tres líneas cuando el ancho lo permite.
- **Headline** (560-650, 2.4-4.4rem en marketing): secciones públicas de una sola idea.
- **Title** (600-720, 1-1.5rem): rutas, programas y paneles.
- **Body** (400-550, 1rem, 1.55-1.7): explicación; medida objetivo de 65-75 caracteres.
- **Label** (650-780, 0.64-0.78rem): metadatos, estados y encabezados de tabla; mayúsculas solo cuando expresan navegación o clasificación.

## Layout

El contenedor máximo es `1360px`, con gutters fluidos de `20-56px` y `16px` en teléfono. La portada alterna superficies de pantalla completa y mantiene bordes laterales comunes. El hero usa una relación de cinco columnas de texto por siete de producto; en móvil apila texto antes de la interfaz.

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
- Encabezado azul marino de `72px`, navegación de `52px`, indicador naranja para el destino activo y enlaces reales que funcionan sin JavaScript. En móvil el contenido se desplaza horizontalmente sin solaparse.

### Indicator Rows
- En escritorio permanecen como tabla. En móvil cada fila es una tarjeta con nombre, último resultado y avance Meta 2027; la ficha expandida conserva gráficos, campos y descargas dentro del mismo flujo.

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
