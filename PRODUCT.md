# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users

Personas que consultan el avance del Plan Estatal de Desarrollo de Nayarit 2021-2027: ciudadanía, personal público, equipos de planeación y personas que analizan programas e indicadores. Su trabajo principal es localizar un programa, entender el desempeño de sus indicadores, revisar su evolución y obtener información para análisis posterior.

## Product Purpose

SIRA hace pública la consulta de programas e indicadores derivados del Plan Estatal de Desarrollo 2021-2027. El producto permite conocer metas, resultados observados, avance hacia 2027, históricos, fichas técnicas y paquetes descargables. El éxito consiste en que una persona pueda pasar de la estructura del Plan a un indicador verificable sin perder contexto.

## Positioning

La navegación conecta la estructura oficial del Plan Estatal de Desarrollo con el seguimiento detallado de cada indicador: tipo de programa, eje rector, eje general, programa, indicador, histórico y descarga.

## Operating Context

La consulta comienza en una portada pública y continúa por programas sectoriales, regionales, especiales o institucionales. Los programas sectoriales se exploran por eje rector y eje general. Cada programa presenta indicadores, resultados anuales, avance de meta, histórico, ficha técnica y descargas. La aplicación debe funcionar en escritorio y dispositivos móviles, con temas claro y oscuro.

## Capabilities and Constraints

- HTML, CSS y JavaScript nativo servido por Express.
- Rutas canónicas y navegación del lado del cliente que deben conservarse.
- API oficial SIRA como fuente principal, con catálogo local de respaldo.
- Visualizaciones con Chart.js y paquetes de descarga con JSZip.
- Los datos, nombres, metas y resultados no deben inventarse.
- La interfaz debe mantener estados de carga, vacío, error y contenido disponible.

## Brand Commitments

- Nombre del producto: SIRA, Seguimiento de Indicadores de Programas Derivados del Plan Estatal de Desarrollo 2021-2027.
- Identidad institucional IPLANAY.
- Colores reconocibles: azul SIRA `#1A87BA`, azul profundo `#1E678F`, naranja `#E66023` y azul marino `#123D55`.
- Tipografía Montserrat.
- Logo institucional disponible en `assets/images/Logo_IPLANAY-BLANCO_07.png`.
- El tono debe ser público, claro, preciso y sin lenguaje promocional exagerado.

## Evidence on Hand

- Catálogo y estructura de programas en `js/catalog.js` y la API oficial.
- Implementación funcional de vistas, rutas, temas y descargas en `js/`.
- Descripción del producto y sus capacidades en `README.md`.
- Identidad, iconos de ejes y tokens existentes en `assets/` y `css/tokens.css`.
- No hay testimonios, clientes, métricas de uso ni afirmaciones comerciales que puedan presentarse como prueba.

## Product Principles

- Presentar información pública verificable antes que mensajes promocionales.
- Conservar el contexto del Plan durante toda la navegación.
- Hacer que la comparación entre meta y resultado sea legible y accesible.
- Reducir el esfuerzo para encontrar, comprender y descargar información.
- Mantener continuidad visual y funcional entre escritorio, móvil y ambos temas.

## Accessibility & Inclusion

La navegación debe funcionar con teclado, conservar foco visible, respetar `prefers-reduced-motion`, mantener contraste suficiente y no comunicar estados únicamente mediante color. Los controles deben conservar nombres accesibles y objetivos táctiles adecuados.
