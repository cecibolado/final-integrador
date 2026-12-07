# CLAUDE.md

## 1. Descripción del proyecto

Desarrollar una aplicación web full-stack de **Control de Stock** para administrar productos, registrar ventas, reponer mercadería y consultar productos con stock bajo.

El proyecto forma parte de un trabajo integrador académico. Se debe desarrollar de manera incremental, documentando las decisiones y el uso de Claude Code.

## 2. Tecnologías obligatorias

- Frontend: React.
- Backend: Node.js y Express.
- Base de datos: MongoDB.
- ODM: Mongoose.
- Pruebas: implementar pruebas de integración para los tres endpoints de negocio y pruebas de componentes del frontend.

No reemplazar estas tecnologías por otras sin autorización.

## 3. Funcionalidades

1. Registrar productos.
2. Consultar el listado de productos.
3. Registrar ventas y descontar unidades del stock.
4. Reponer stock.
5. Consultar productos con stock bajo.

### Datos de cada producto

- nombre
- precio
- stock
- stockMinimo

## 4. Historias de usuario

- HU01: Registrar un producto.
- HU02: Consultar productos.
- HU03: Registrar una venta.
- HU04: Reponer stock.
- HU05: Consultar productos con stock bajo.

Las historias y sus criterios de aceptación están documentados en el tablero de Trello del proyecto.

## 5. Reglas de negocio

- No permitir productos sin nombre.
- El precio debe ser mayor que cero.
- El stock inicial no puede ser negativo.
- El stock mínimo no puede ser negativo.
- No permitir ventas con cantidades menores o iguales a cero.
- No permitir vender más unidades que las disponibles.
- Una venta válida debe descontar el stock.
- Una reposición válida debe incrementar el stock.
- Los productos con stock bajo son aquellos cuyo stock actual es menor o igual que el stock mínimo (`stock <= stockMinimo`). Criterio confirmado por la autora al implementar HU05; antes figuraba como «menor que».
- Los errores deben manejarse con respuestas HTTP apropiadas.

## 6. Organización del desarrollo

Proponer una estructura ordenada y modular para frontend y backend.

Separar responsabilidades mediante rutas, controladores, modelos, servicios y validaciones cuando corresponda.

## 7. Forma de trabajo con Claude Code

- Analizar la consigna antes de comenzar.
- Proponer un plan de desarrollo por etapas.
- Esperar mi aprobación antes de implementar cada etapa.
- Trabajar historia de usuario por historia de usuario.
- Explicar los cambios realizados con lenguaje claro.
- No agregar funcionalidades que no hayan sido solicitadas.
- No instalar dependencias sin explicar previamente para qué sirven y solicitar autorización.
- No modificar pruebas únicamente para hacerlas pasar.
- Ayudarme a comprender el código porque debo defender académicamente el proyecto.

## 8. Pruebas

Desarrollar pruebas de integración para los tres endpoints principales de negocio:

- Registrar una venta.
- Reponer stock.
- Consultar productos con stock bajo.

Contemplar casos exitosos y errores.

También desarrollar pruebas de componentes del frontend.

## 9. Seguridad y configuración

- Utilizar variables de entorno.
- No subir archivos `.env` al repositorio.
- Crear un `.env.example` sin credenciales reales.
- Validar los datos recibidos desde el cliente.
- Manejar los errores de manera controlada.

## 10. Documentación obligatoria

Mantener actualizados:

- README.md
- CLAUDE.md
- docs/prompts.md
- docs/reflexion.md
- Documentación de la API.

Registrar los prompts utilizados, las propuestas de Claude, las revisiones realizadas y las correcciones efectuadas.

## 11. Criterio general

Priorizar un desarrollo ordenado, funcional, seguro y comprensible. No avanzar a la siguiente etapa sin revisar y aprobar la anterior.

## 12. Decisiones confirmadas

### Alcance funcional

- Las ventas solo descuentan unidades del stock. No se guarda historial de ventas ni se crea una colección adicional.
- La reposición rechaza cantidades menores o iguales a cero con error 400.
- Se permiten productos con nombres duplicados.
- `stock` y `stockMinimo` deben ser números enteros ≥ 0. El `precio` admite decimales (> 0).
- Los valores numéricos deben enviarse como números JSON; los textos (`"10"`) se rechazan con 400.
- El campo `__v` de Mongoose se oculta en las respuestas de la API (`toJSON: { versionKey: false }`), pero se conserva en la base de datos.
- HU01 y HU02 tienen pruebas de integración permanentes (`tests/integration/productos.test.js`), además de las exigidas para HU03, HU04 y HU05.
- `GET /api/productos` devuelve los productos ordenados alfabéticamente por nombre (collation `es`: sin distinguir mayúsculas ni acentos).
- Después de registrar un producto, una venta o una reposición, el frontend vuelve a pedir el listado al servidor (en lugar de modificarlo localmente) para evitar duplicados y mostrar siempre los datos reales.
- Venta (HU03): body `{ "cantidad": n }` con n entero > 0. Responde 200 con el producto actualizado. Verificación y descuento en una única operación atómica (`findOneAndUpdate` con `stock: { $gte: cantidad }` y `$inc`) para que ventas simultáneas nunca dejen el stock negativo. Orden de validación: id (400) → cantidad (400) → existencia (404) → stock (409).
- Reposición (HU04): body `{ "cantidad": n }` con n entero > 0, sin máximo. Responde 200 con el producto actualizado o 404 si no existe. Incremento atómico con `$inc` (suma, no reemplaza; las operaciones simultáneas no se pierden). Se puede reponer un producto con stock 0.
- Stock bajo (HU05): `GET /api/productos/stock-bajo` responde 200 con los productos que cumplen `stock <= stockMinimo` (array vacío si no hay alertas), ordenados por nombre como el listado general. El filtro lo hace MongoDB con `$expr: { $lte: ['$stock', '$stockMinimo'] }` (compara dos campos del mismo documento). En el frontend, sección «Productos con stock bajo» (`LowStockList`, hook `useStockBajo`) debajo del listado; se vuelve a pedir después de registrar un producto, una venta o una reposición.
- Las validaciones de `:id` y `cantidad` están en `backend/src/validations/stock.validation.js` y en `frontend/src/validations/cantidad.js`, compartidas por HU03 y HU04.
- En el frontend, la venta y la reposición se hacen desde el listado: botones «Vender» (deshabilitado si el stock es 0) y «Reponer stock» (siempre habilitado) por fila, que abren `SaleForm` o `RestockForm` debajo de la fila. Solo un formulario abierto a la vez, sea de venta o de reposición.
- Los criterios de aceptación de HU01 a HU05 están en Trello y se compartirán al trabajar cada historia.

### Tecnología

- Lenguaje: JavaScript (no TypeScript).
- Backend en CommonJS (`require`), Express 5, separación `app.js` (configuración) / `server.js` (conexión y `listen`).
- Base de datos de desarrollo: MongoDB Atlas. Las pruebas usan `mongodb-memory-server` (nunca Atlas).
- Frontend creado con Vite. Estilos con CSS simple, sin librerías de diseño. HTTP con `fetch` nativo.
- Pruebas: Jest + Supertest (backend), Vitest + Testing Library (frontend).
- Frontend: las llamadas HTTP pasan por `services/api.js` (función `request` y `ApiError`); la validación de formularios va en `validations/`; los campos usan el componente reutilizable `FormField`. La carga de datos va en hooks (`hooks/`, por ejemplo `useProductos`) y los componentes de listado son de presentación (reciben los datos por props). El formato de valores va en `utils/formato.js`. Estilos compartidos en `index.css` y estilos propios de cada componente en su `.css`.

### API

| HU | Método | Ruta | Éxito | Errores |
|---|---|---|---|---|
| HU01 | POST | `/api/productos` | 201 | 400 |
| HU02 | GET | `/api/productos` | 200 | 500 |
| HU03 | POST | `/api/productos/:id/venta` | 200 | 400, 404, 409 (stock insuficiente) |
| HU04 | POST | `/api/productos/:id/reposicion` | 200 | 400, 404 |
| HU05 | GET | `/api/productos/stock-bajo` | 200 | 500 |

- Formato de error uniforme: `{ "error": "mensaje" }`.
- Stock bajo: `stock <= stockMinimo` (menor o igual; un producto con stock igual al mínimo ya genera alerta).
- La ruta `/stock-bajo` se declara antes que `/:id`.

### Git

- No realizar commits automáticamente: los realiza la autora después de revisar los cambios.
- No subir nada a GitHub hasta que se indique.
- No incluir credenciales reales en ningún archivo.

### Calidad de código

- Frontend: ESLint (flat config en `frontend/eslint.config.js`) con reglas recomendadas de JavaScript, `react-hooks` y `react-refresh`. Ejecutar con `npm run lint`.

### Base de datos

- El esquema `Product` no declara índices propios (solo `_id`). Hay pruebas de regresión que lo verifican.
- Incidente resuelto (HU03): la base por defecto `test` de Atlas tenía un índice único obsoleto `sku_1` (de otro proyecto) que impedía registrar más de un producto (error E11000). Se eliminó con autorización de la autora. Ante un error E11000 sobre un campo que el modelo no tiene, revisar los índices de la colección en Atlas antes de cambiar el código.

## 13. Pendientes antes de la entrega final

- [ ] **Revisar advertencias de `npm audit` en el backend.** 19 advertencias de severidad moderada (detectadas en la Etapa 0, 2026-12-06), todas en dependencias de desarrollo: `glob` (<=14.0.5) y `minimatch` (7.0.0 - 11.0.7), usadas internamente por Jest. No afectan al código de producción (`npm audit --omit=dev` reporta 0). **No ejecutar `npm audit fix --force`** sin evaluar antes el impacto: puede cambiar Jest a una versión incompatible. Verificar si una actualización normal de Jest las resuelve.
- [ ] **Revisar el ajuste de compatibilidad driver MongoDB / Jest.** En `backend/tests/setup.js` se pasa `{ runtimeAdapters: { os } }` a `mongoose.connect` porque el driver de MongoDB ≥ 7.6 falla dentro de Jest (problema conocido NODE-7832: el `import('os')` dinámico es bloqueado por el entorno de Jest y la conexión se rechaza con "Missing required sub-document 'driver'"). Solo afecta a las pruebas. Si una versión futura del driver corrige el problema, el ajuste puede quitarse.
- [ ] **Base de datos propia en Atlas (decisión de la autora).** La URI del `.env` no indica nombre de base, por lo que se usa `test`, compartida con proyectos anteriores del mismo cluster. Se recomienda agregar un nombre (por ejemplo `/controlstock`) en el `.env`; la base nueva empezaría vacía.