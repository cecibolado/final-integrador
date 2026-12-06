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
| `stock` | Number | No negativo |
| `stockMinimo` | Number | No negativo |

## Endpoints

| HU | Método | Ruta | Estado |
|---|---|---|---|
| HU01 | POST | `/api/productos` | Pendiente |
| HU02 | GET | `/api/productos` | Pendiente |
| HU03 | POST | `/api/productos/:id/venta` | Pendiente |
| HU04 | POST | `/api/productos/:id/reposicion` | Pendiente |
| HU05 | GET | `/api/productos/stock-bajo` | Pendiente |

El detalle de cada endpoint (body, respuestas y ejemplos) se documenta al implementar cada historia de usuario.
