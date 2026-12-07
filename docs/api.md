# Documentación de la API

URL base (desarrollo): `http://localhost:3000/api`

## Convenciones generales

- Las peticiones y respuestas usan formato JSON (`Content-Type: application/json`).
- Todos los errores responden con el mismo formato:

```json
{ "error": "Descripción del error" }
```

### Códigos HTTP utilizados

| Código | Significado | Cuándo se usa |
|---|---|---|
| 200 | OK | Consulta u operación exitosa |
| 201 | Created | Producto creado |
| 400 | Bad Request | Datos inválidos, id con formato incorrecto o JSON mal formado |
| 404 | Not Found | Producto o ruta inexistente |
| 409 | Conflict | La petición es válida pero choca con el estado actual (stock insuficiente) |
| 500 | Internal Server Error | Error inesperado del servidor (sin exponer detalles internos) |

## Modelo: Producto

| Campo | Tipo | Reglas |
|---|---|---|
| `_id` | ObjectId | Generado por MongoDB |
| `nombre` | String | Obligatorio |
| `precio` | Number | Mayor que cero |
| `stock` | Number | Entero, no negativo |
| `stockMinimo` | Number | Entero, no negativo |

El campo interno `__v` (control de versiones de Mongoose) se guarda en la base de datos pero no se incluye en las respuestas.

## Endpoints

| HU | Método | Ruta | Estado |
|---|---|---|---|
| HU01 | POST | `/api/productos` | Implementado |
| HU02 | GET | `/api/productos` | Implementado |
| HU03 | POST | `/api/productos/:id/venta` | Pendiente |
| HU04 | POST | `/api/productos/:id/reposicion` | Pendiente |
| HU05 | GET | `/api/productos/stock-bajo` | Pendiente |

El detalle de cada endpoint (body, respuestas y ejemplos) se documenta al implementar cada historia de usuario.

---

### POST `/api/productos`: Registrar un producto (HU01)

Crea un producto nuevo.

**Body:**

```json
{
  "nombre": "Yerba",
  "precio": 1500,
  "stock": 10,
  "stockMinimo": 3
}
```

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `nombre` | string | Sí | No vacío (se eliminan espacios al inicio y al final) |
| `precio` | number | Sí | Mayor que 0 |
| `stock` | number | Sí | Entero mayor o igual a 0 |
| `stockMinimo` | number | Sí | Entero mayor o igual a 0 |

- El precio admite decimales; el stock y el stock mínimo no.
- Los valores numéricos deben enviarse como números JSON (`1500`), no como texto (`"1500"`).
- Los campos adicionales se ignoran.
- Se permiten nombres duplicados.

**Respuesta exitosa: `201 Created`**

```json
{
  "_id": "6b15f65b1e3b68c578865a8d",
  "nombre": "Yerba",
  "precio": 1500,
  "stock": 10,
  "stockMinimo": 3
}
```

**Errores: `400 Bad Request`**

Si hay varios campos inválidos, todos los mensajes se informan juntos, separados por punto.

| Situación | Mensaje |
|---|---|
| Nombre ausente, vacío o no es texto | `El nombre es obligatorio y no puede estar vacío` |
| Precio ausente, no numérico o ≤ 0 | `El precio debe ser un número mayor que cero` |
| Stock ausente, no entero o < 0 | `El stock debe ser un número entero mayor o igual a cero` |
| Stock mínimo ausente, no entero o < 0 | `El stock mínimo debe ser un número entero mayor o igual a cero` |
| Sin body o body que no es un objeto | `Debe enviar los datos del producto en formato JSON` |
| JSON mal formado | `El cuerpo de la petición no es un JSON válido` |

Ejemplo:

```json
{ "error": "El precio debe ser un número mayor que cero. El stock debe ser un número entero mayor o igual a cero" }
```

---

### GET `/api/productos`: Consultar productos (HU02)

Devuelve todos los productos registrados.

**Body:** no recibe.

**Orden:** alfabético por `nombre`, según las reglas del español: no distingue mayúsculas ni acentos (`azúcar`, `Café`, `Yerba`).

**Respuesta exitosa: `200 OK`**

```json
[
  {
    "_id": "6b15f65b1e3b68c578865a8e",
    "nombre": "Azúcar",
    "precio": 900.5,
    "stock": 0,
    "stockMinimo": 5
  },
  {
    "_id": "6b15f65b1e3b68c578865a8d",
    "nombre": "Yerba",
    "precio": 1500,
    "stock": 10,
    "stockMinimo": 3
  }
]
```

Si no hay productos, responde `200` con un array vacío:

```json
[]
```

**Errores: `500 Internal Server Error`**

Si ocurre un problema con la base de datos, el detalle interno no se expone al cliente:

```json
{ "error": "Error interno del servidor" }
```
