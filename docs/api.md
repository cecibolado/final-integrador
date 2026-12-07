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
| HU03 | POST | `/api/productos/:id/venta` | Implementado |
| HU04 | POST | `/api/productos/:id/reposicion` | Implementado |
| HU05 | GET | `/api/productos/stock-bajo` | Implementado |

El detalle de cada endpoint (body, respuestas y ejemplos) se documenta a continuación.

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

---

### POST `/api/productos/:id/venta`: Registrar una venta (HU03)

Descuenta del stock del producto la cantidad vendida. No se guarda historial de ventas.

**Parámetro de ruta:** `id`, el `_id` del producto (24 caracteres hexadecimales).

**Body:**

```json
{ "cantidad": 3 }
```

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `cantidad` | number | Sí | Entero mayor que 0 y menor o igual al stock disponible |

- Se puede vender exactamente todo el stock (queda en 0).
- Los demás campos del body se ignoran.

**Respuesta exitosa: `200 OK`**

Devuelve el producto con el stock ya actualizado:

```json
{
  "_id": "6b15f65b1e3b68c578865a8d",
  "nombre": "Yerba",
  "precio": 1500,
  "stock": 7,
  "stockMinimo": 3
}
```

**Errores**

| Código | Situación | Mensaje |
|---|---|---|
| 400 | `id` con formato inválido | `El id del producto no es válido` |
| 400 | Cantidad ausente, no entera, ≤ 0 o no numérica | `La cantidad debe ser un número entero mayor que cero` |
| 400 | Sin body o body que no es un objeto | `Debe enviar la cantidad en formato JSON` |
| 404 | No existe un producto con ese `id` | `El producto no existe` |
| 409 | La cantidad supera el stock disponible | `Stock insuficiente: se intentó vender 6 y hay 5 disponibles` |

Las validaciones se aplican en este orden: `id`, luego cantidad, luego existencia del producto y stock.

**Ventas simultáneas**

La verificación del stock y el descuento se realizan en una única operación atómica de MongoDB:

```js
Product.findOneAndUpdate(
  { _id: id, stock: { $gte: cantidad } },  // condición: existe y hay stock suficiente
  { $inc: { stock: -cantidad } }           // descuento
)
```

Si varias ventas llegan al mismo tiempo, MongoDB las aplica de a una y la condición se evalúa con el stock real en cada caso. El stock nunca queda negativo: las ventas que ya no tienen stock suficiente reciben `409`.

---

### POST `/api/productos/:id/reposicion`: Reponer stock (HU04)

Suma la cantidad indicada al stock actual del producto (no lo reemplaza).

**Parámetro de ruta:** `id`, el `_id` del producto (24 caracteres hexadecimales).

**Body:**

```json
{ "cantidad": 5 }
```

| Campo | Tipo | Obligatorio | Regla |
|---|---|---|---|
| `cantidad` | number | Sí | Entero mayor que 0 (sin máximo) |

- Se puede reponer un producto con stock 0.
- Los demás campos del body se ignoran: no es posible reemplazar el stock ni modificar otros datos con este endpoint.

**Respuesta exitosa: `200 OK`**

Devuelve el producto con el stock ya actualizado (por ejemplo, de 10 a 15):

```json
{
  "_id": "6b15f65b1e3b68c578865a8d",
  "nombre": "Yerba",
  "precio": 1500,
  "stock": 15,
  "stockMinimo": 3
}
```

**Errores**

| Código | Situación | Mensaje |
|---|---|---|
| 400 | `id` con formato inválido | `El id del producto no es válido` |
| 400 | Cantidad ausente, no entera, ≤ 0 o no numérica | `La cantidad debe ser un número entero mayor que cero` |
| 400 | Sin body o body que no es un objeto | `Debe enviar la cantidad en formato JSON` |
| 404 | No existe un producto con ese `id` | `El producto no existe` |

Las validaciones de `id` y cantidad son las mismas que en la venta (HU03).

**Reposiciones simultáneas**

El incremento se realiza con el operador atómico `$inc` de MongoDB:

```js
Product.findByIdAndUpdate(id, { $inc: { stock: cantidad } })
```

Si varias reposiciones (o ventas) llegan al mismo tiempo, todas se aplican sobre el valor real y ninguna se pierde.

---

### GET `/api/productos/stock-bajo`: Consultar productos con stock bajo (HU05)

Devuelve los productos cuyo stock actual es **menor o igual** a su stock mínimo (`stock <= stockMinimo`).

**Body:** no recibe.

**Orden:** alfabético por `nombre`, igual que `GET /api/productos`.

**Filtrado en la base de datos:** la condición la evalúa MongoDB, por lo que solo se envían los productos con stock bajo (no el catálogo completo):

```js
Product.find({ $expr: { $lte: ['$stock', '$stockMinimo'] } })
```

Se usa `$expr` porque la condición compara dos campos del mismo producto entre sí.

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
    "_id": "6b15f65b1e3b68c578865a8f",
    "nombre": "Café",
    "precio": 4200,
    "stock": 3,
    "stockMinimo": 3
  }
]
```

En el ejemplo, «Café» aparece porque su stock es igual al mínimo. Si ningún producto tiene stock bajo, responde `200` con un array vacío: `[]`.

**Errores: `500 Internal Server Error`**

```json
{ "error": "Error interno del servidor" }
```

**Ruta:** `/stock-bajo` se declara antes que las rutas con `:id`, para que "stock-bajo" nunca se interprete como el id de un producto.
