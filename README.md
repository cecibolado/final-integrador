# Control de Stock

Aplicación web full-stack para administrar productos, registrar ventas, reponer mercadería y consultar productos con stock bajo.

Trabajo integrador académico desarrollado de forma incremental con asistencia de Claude Code.

## Funcionalidades

| HU | Funcionalidad | Estado |
|---|---|---|
| HU01 | Registrar un producto | Implementado (backend y frontend) |
| HU02 | Consultar productos | Implementado (backend y frontend) |
| HU03 | Registrar una venta | Implementado (backend y frontend) |
| HU04 | Reponer stock | Implementado (backend y frontend) |
| HU05 | Consultar productos con stock bajo | Implementado (backend y frontend) |

## Tecnologías

| Capa | Tecnología |
|---|---|
| Frontend | React 19 + Vite |
| Backend | Node.js + Express 5 |
| Base de datos | MongoDB Atlas + Mongoose |
| Pruebas backend | Jest + Supertest + mongodb-memory-server |
| Pruebas frontend | Vitest + Testing Library |
| Calidad de código (frontend) | ESLint |

## Requisitos

- Node.js 20 o superior (desarrollado con Node 22)
- npm
- Una cuenta de MongoDB Atlas (solo para ejecutar la aplicación; las pruebas no la necesitan)

## Estructura del proyecto

```
ControlStock/
├── backend/
│   ├── src/
│   │   ├── config/         # Conexión a la base de datos
│   │   ├── controllers/    # Reciben la petición y arman la respuesta
│   │   ├── middlewares/    # Manejo centralizado de errores
│   │   ├── models/         # Esquemas de Mongoose
│   │   ├── routes/         # Definición de endpoints
│   │   ├── services/       # Lógica de negocio
│   │   ├── utils/          # Utilidades (AppError)
│   │   ├── validations/    # Validación de datos recibidos
│   │   ├── app.js          # Configuración de Express
│   │   └── server.js       # Punto de entrada: conecta a la BD y levanta el servidor
│   ├── tests/
│   │   ├── integration/    # Pruebas de integración de endpoints
│   │   └── setup.js        # Base MongoDB en memoria para las pruebas
│   └── .env.example
├── frontend/
│   ├── src/
│   │   ├── components/     # Componentes de cada funcionalidad (y sus pruebas)
│   │   ├── hooks/          # Hooks personalizados (carga de datos desde la API)
│   │   ├── services/       # Llamadas HTTP a la API
│   │   ├── utils/          # Utilidades de presentación (formato de precios)
│   │   ├── validations/    # Validación de formularios antes de enviar
│   │   ├── App.jsx
│   │   └── main.jsx
│   └── .env.example
├── docs/
│   ├── api.md              # Documentación de la API
│   ├── prompts.md          # Registro de prompts usados con Claude Code
│   └── reflexion.md        # Reflexión sobre el uso de IA
├── CLAUDE.md               # Instrucciones y decisiones del proyecto para Claude Code
└── README.md
```

## Configuración

### 1. Instalar dependencias

```bash
cd backend
npm install

cd ../frontend
npm install
```

### 2. Configurar MongoDB Atlas

1. Crear un cluster gratuito (M0) en MongoDB Atlas.
2. En **Database Access**, crear un usuario con contraseña.
3. En **Network Access**, autorizar la IP propia.
4. Copiar la cadena de conexión (*connection string*).

### 3. Variables de entorno

En `backend/`, copiar `.env.example` como `.env` y completar `MONGODB_URI`:

```
PORT=3000
MONGODB_URI=mongodb+srv://<usuario>:<contraseña>@<cluster>.mongodb.net/<baseDeDatos>
CLIENT_URL=http://localhost:5173
```

El archivo `.env` está excluido del repositorio mediante `.gitignore`.

En `frontend/` el `.env` es opcional: por defecto la API se busca en `http://localhost:3000/api`.

## Ejecución

```bash
# Backend (con reinicio automático)
cd backend
npm run dev

# Frontend (en otra terminal)
cd frontend
npm run dev
```

- Frontend: http://localhost:5173
- API: http://localhost:3000/api

## Pruebas

```bash
# Pruebas de integración del backend (usan una base en memoria, no Atlas)
cd backend
npm test

# Pruebas de componentes del frontend
cd frontend
npm test            # modo observación: se re-ejecutan al guardar cambios (salir con q)
npx vitest run      # una sola ejecución
```

| Archivo de pruebas | Cubre |
|---|---|
| `backend/tests/integration/productos.test.js` | HU01 `POST /api/productos` (32, incluidas 3 de regresión por índices) y HU02 `GET /api/productos` (6): 38 pruebas |
| `backend/tests/integration/venta.test.js` | HU03 `POST /api/productos/:id/venta`: casos válidos, 400, 404, 409 y ventas simultáneas (20 pruebas) |
| `backend/tests/integration/reposicion.test.js` | HU04 `POST /api/productos/:id/reposicion`: casos válidos, 400, 404 y reposiciones simultáneas (19 pruebas) |
| `backend/tests/integration/stockBajo.test.js` | HU05 `GET /api/productos/stock-bajo`: criterio `stock <= stockMinimo`, array vacío, actualización tras venta y reposición, y error 500 (4 pruebas) |
| `frontend/src/components/ProductForm.test.jsx` | HU01: formulario de registro (20 pruebas) |
| `frontend/src/components/ProductList.test.jsx` | HU02: estados del listado (9), HU03: acción «Vender» (7) y HU04: acción «Reponer stock» (7): 23 pruebas |
| `frontend/src/components/SaleForm.test.jsx` | HU03: formulario de venta (16 pruebas) |
| `frontend/src/components/RestockForm.test.jsx` | HU04: formulario de reposición (16 pruebas) |
| `frontend/src/components/LowStockList.test.jsx` | HU05: sección de stock bajo con datos, sin alertas y con error (3 pruebas) |
| `frontend/src/services/api.test.js` | Capa de API: respuestas, errores 4xx/5xx y falta de conexión (15 pruebas) |
| `frontend/src/App.test.jsx` | Integración: carga inicial, error, actualización tras registrar, vender y reponer, y actualización del stock bajo tras una venta (10 pruebas) |

La primera ejecución de las pruebas del backend descarga MongoDB (~780 MB comprimido, ~75 MB una vez instalado) y lo guarda en `backend/node_modules/.cache`. Las ejecuciones siguientes no vuelven a descargarlo.

## Análisis de código

```bash
cd frontend
npm run lint
```

## Documentación

- [Documentación de la API](docs/api.md)
- [Registro de prompts](docs/prompts.md)
- [Reflexión](docs/reflexion.md)
