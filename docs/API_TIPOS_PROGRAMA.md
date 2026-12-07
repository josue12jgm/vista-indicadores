# Propuesta de API para tipos de programa

## Objetivo

Extender las consultas actuales para distinguir programas sectoriales, regionales, especiales e institucionales sin romper a los clientes que hoy consumen únicamente programas sectoriales.

Esta especificación documenta el contrato esperado. La API oficial todavía no implementa el parámetro `tipo`, por lo que el frontend vigente continúa consultando los endpoints actuales sin enviarlo.

## Valores permitidos

| Valor de API | Ruta web |
| --- | --- |
| `sectorial` | `/sectoriales` |
| `regional` | `/regionales` |
| `especial` | `/especiales` |
| `institucional` | `/institucionales` |

Los valores de API son singulares. Las rutas web son plurales porque representan catálogos.

## Catálogo de programas

```http
GET /api/consulta/programas?tipo=sectorial
GET /api/consulta/programas?tipo=regional
GET /api/consulta/programas?tipo=especial
GET /api/consulta/programas?tipo=institucional
```

Durante la transición, una consulta sin `tipo` debe conservar el comportamiento actual y devolver los programas sectoriales:

```http
GET /api/consulta/programas
```

### Respuesta sectorial

```json
{
  "data": [
    {
      "id": 38,
      "numero": 38,
      "tipo_programa": "sectorial",
      "nombre": "Para la Igualdad entre Mujeres y Hombres",
      "eje_rector": "Ejes Transversales",
      "eje_general": "Igualdad e Inclusión",
      "numero_indicadores": 4
    }
  ]
}
```

### Respuesta de un tipo directo

```json
{
  "data": [
    {
      "id": 12,
      "numero": 12,
      "tipo_programa": "regional",
      "nombre": "Programa Regional Norte",
      "eje_rector": null,
      "eje_general": null,
      "numero_indicadores": 3
    }
  ]
}
```

### Reglas del catálogo

- `id` es obligatorio, estable y apto para formar una URL.
- `tipo_programa` es obligatorio y debe coincidir con el filtro solicitado.
- `nombre` y `numero_indicadores` son obligatorios.
- `numero` puede conservarse como dato institucional de presentación.
- `eje_rector` y `eje_general` son obligatorios para `sectorial`.
- `eje_rector` y `eje_general` deben ser `null` para los otros tipos.
- La identidad lógica de un programa es la combinación `tipo_programa + id`; no se presupone que el ID sea único entre tipos.
- Los IDs no deben cambiar cuando se modifica el nombre de un programa.

## Indicadores por programa

El tipo también debe enviarse al consultar los indicadores, pues dos categorías podrían reutilizar el mismo ID.

```http
GET /api/consulta/programa/38/indicadores?tipo=sectorial
GET /api/consulta/programa/12/indicadores?tipo=regional
```

La estructura actual de cada indicador puede conservarse. Se recomienda agregar el contexto de pertenencia:

```json
{
  "data": [
    {
      "id": "4",
      "programa_id": 38,
      "tipo_programa": "sectorial",
      "nombre": "Nombre del indicador",
      "objetivo_especifico": "Objetivo específico",
      "tendencia_esperada": "Ascendente",
      "medida": {
        "unidad": "Porcentaje",
        "siglas": "%"
      },
      "resultados": []
    }
  ]
}
```

`programa_id` y `tipo_programa` permiten comprobar que la respuesta corresponde al programa solicitado.

## Errores

### Tipo inválido

```http
HTTP/1.1 400 Bad Request
Content-Type: application/json
```

```json
{
  "error": "El tipo de programa no es válido"
}
```

### Programa inexistente dentro del tipo

```http
HTTP/1.1 404 Not Found
Content-Type: application/json
```

```json
{
  "error": "El programa solicitado no existe para el tipo indicado"
}
```

Los errores de comunicación con el servicio oficial continúan utilizando `502` y los tiempos de espera `504`.

## Cambios requeridos en el proxy

Cuando la API oficial implemente este contrato, `server/routes/consulta.routes.js` deberá:

1. Aceptar y validar `tipo` en las dos consultas.
2. Traducir los valores permitidos sin modificar su escritura.
3. Reenviar el parámetro al servicio oficial.
4. Mantener `tipo` dentro de la URL usada como clave de caché.
5. Conservar temporalmente la ausencia de `tipo` como alias de `sectorial`.

No se debe activar el envío desde el frontend antes de desplegar el cambio en la API oficial. De lo contrario, el proxy aceptaría una variante que el servicio de origen todavía podría rechazar o ignorar.

## Rutas del frontend

Las rutas canónicas usan los IDs devueltos por la API:

```text
/sectoriales/:programaId
/sectoriales/:programaId/:indicadorId
/regionales/:programaId
/regionales/:programaId/:indicadorId
/especiales/:programaId
/especiales/:programaId/:indicadorId
/institucionales/:programaId
/institucionales/:programaId/:indicadorId
```

Los nombres de programas e indicadores no forman parte de la URL y pueden actualizarse sin romper enlaces guardados.
