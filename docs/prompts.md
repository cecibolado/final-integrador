# Registro de prompts

Registro de los prompts utilizados con Claude Code, las propuestas recibidas, las revisiones realizadas y las correcciones efectuadas.

---

## Prompt 1: Análisis inicial y plan de trabajo

**Etapa:** Planificación

**Prompt (resumen):** Leer y analizar CLAUDE.md, revisar la carpeta, proponer arquitectura de frontend y backend, dependencias, endpoints, organización de pruebas, división en etapas según HU01 a HU05 y documentación a generar. Sin crear archivos, escribir código ni instalar dependencias.

**Propuesta de Claude:**
- Estructura con carpetas `backend/`, `frontend/` y `docs/` en un mismo repositorio.
- Backend en capas: rutas, controladores, servicios, validaciones, modelos y middleware de errores. Separación `app.js` / `server.js` para poder probar la app sin levantar el servidor.
- Venta con operación atómica de MongoDB (`findOneAndUpdate` con condición `stock >= cantidad`) para evitar stock negativo con ventas simultáneas.
- Stock bajo con `$expr` (`stock < stockMinimo`).
- Endpoints REST bajo `/api/productos`, con 409 para stock insuficiente.
- Pruebas de integración con Jest + Supertest + mongodb-memory-server; pruebas de componentes con Vitest + Testing Library.
- Siete etapas: preparación, HU01 a HU05 y cierre.
- Preguntas sobre información faltante (criterios de Trello, historial de ventas, reposición ≤ 0, base de datos, lenguaje, nombres duplicados, estilos).

**Revisión y decisiones:**
- Se aprobó la arquitectura y el plan.
- Las ventas solo descuentan stock (sin historial).
- La reposición rechaza cantidades ≤ 0 con 400.
- Base de datos: MongoDB Atlas. Lenguaje: JavaScript. CSS simple. Se permiten nombres duplicados.
- Se autorizó renombrar `claude.md` a `CLAUDE.md`.

---

## Prompt 2: Detalle de la Etapa 0

**Etapa:** 0, Preparación

**Prompt (resumen):** Explicar qué acciones se realizarán, qué paquetes se instalarán y para qué sirve cada uno, antes de ejecutar nada.

**Propuesta de Claude:** Detalle de los pasos (renombrado, Git, backend, frontend, documentación, verificación), justificación de cada dependencia y de decisiones como CommonJS, Express 5 y CORS restringido al frontend.

**Revisión y decisiones:**
- Se autorizaron las dependencias, incluido ESLint.
- No configurar credenciales de Atlas (las configura la autora localmente).
- No realizar commits automáticos ni subir a GitHub.

---

## Prompt 3: Ejecución de la Etapa 0

**Etapa:** 0, Preparación

**Prompt (resumen):** Ejecutar la Etapa 0 en orden, explicando cada paso y verificando que no haya errores.

**Resultado:**
- Repositorio Git inicializado, `.gitignore` creado antes de cualquier `.env`.
- Backend: Express, Mongoose, dotenv y CORS instalados; app base, conexión a la BD, manejo de errores y setup de pruebas.
- Frontend: proyecto React con Vite, plantilla de demostración eliminada, Vitest y Testing Library configurados.
- Documentación inicial creada.

**Correcciones / desvíos detectados:**
- La versión actual de la plantilla de Vite incluye **oxlint** en lugar de ESLint. Como no estaba autorizado, se quitó y se dejó la decisión pendiente.
- dotenv mostraba un mensaje informativo al iniciar; se silenció con la opción `quiet: true`.

---

## Prompt 4: Configuración de ESLint y cierre de la Etapa 0

**Etapa:** 0, Preparación

**Prompt (resumen):** Elegir ESLint en lugar de oxlint, con una configuración sencilla compatible con React y Vite. Aclarar la diferencia entre Vite 8.4.1 y "plantilla Vite 9.4". Registrar las advertencias de `npm audit` sin aplicar actualizaciones forzadas.

**Resultado:**
- Instalados `eslint`, `@eslint/js`, `eslint-plugin-react-hooks`, `eslint-plugin-react-refresh` y `globals`.
- Configuración en `frontend/eslint.config.js` (formato flat config) y script `npm run lint`.
- Verificado que el proyecto pasa el linter y que detecta errores reales (variable sin usar, hook llamado condicionalmente).
- Advertencias de `npm audit` registradas en CLAUDE.md, sección 13 "Pendientes antes de la entrega final".

**Aclaración:** `create-vite` (v9.4.0) es la herramienta que genera el proyecto; `vite` (v8.4.1) es la herramienta de compilación instalada en el proyecto. Son paquetes distintos con versiones independientes.

**Decisión:** Se aprobó la Etapa 0.

---

## Prompt 5: HU01, Registrar un producto (backend)

**Etapa:** 1, HU01

**Prompt (resumen):** Implementar `POST /api/productos` en el backend de forma incremental, con estos criterios de aceptación: nombre obligatorio y no vacío, precio > 0, stock ≥ 0, stock mínimo ≥ 0, guardado en MongoDB, respuesta 201 con el producto creado y 400 con mensaje claro ante datos inválidos. Sin frontend, sin otras HU, sin dependencias nuevas.

**Propuesta e implementación de Claude:**
- `models/Product.js`: esquema Mongoose con tipos, campos obligatorios y reglas. El precio usa un validador propio porque `min` de Mongoose acepta el límite (≥) y se necesita > 0.
- `validations/product.validation.js`: middleware que valida los tipos exactos antes de llegar a la base de datos. Es necesario porque Mongoose convierte valores automáticamente (por ejemplo, `"10"` → 10, `true` → 1).
- `services/product.service.js`: crea el producto tomando solo los 4 campos permitidos, de modo que un `_id` u otros campos enviados por el cliente se ignoran.
- `controllers/product.controller.js`: responde 201 con el producto. Sin try/catch, porque Express 5 deriva los errores de funciones async al manejador central.
- `routes/product.routes.js`: `POST /` → validación → controlador.
- `app.js`: monta las rutas en `/api/productos`.

**Decisiones tomadas:**
- Doble validación: el middleware (tipos y reglas, mensajes claros) y el modelo (última barrera de integridad).
- Se informan todos los errores de validación juntos en un único mensaje.
- `nombre` se guarda sin espacios al inicio y al final (`trim`).
- Valores numéricos enviados como texto se rechazan con 400.

**Verificación:** script temporal con Supertest y MongoDB en memoria: 25 de 25 casos correctos (6 exitosos, 17 de error con 400, verificación de que ningún dato inválido se guardó y validación del modelo).

**Correcciones / desvíos detectados:**
- El script de verificación se ejecutó desde la raíz del proyecto, por lo que mongodb-memory-server descargó nuevamente MongoDB en una caché global del usuario. Se eliminó esa copia duplicada.
- El README indicaba una descarga de ~100 MB; el tamaño real es ~780 MB comprimido (~75 MB instalado). Se corrigió.

**Revisión de la autora:** backend aprobado con tres ajustes (ver Prompt 6). Se respondieron las preguntas abiertas: stock entero, ocultar `__v` y crear pruebas permanentes de HU01.

---

## Prompt 6: Ajustes de HU01 (backend)

**Etapa:** 1, HU01

**Prompt (resumen):** (1) Que `stock` y `stockMinimo` acepten solo enteros ≥ 0 y el precio siga siendo > 0. (2) Ocultar `__v` en las respuestas sin afectar el funcionamiento interno de Mongoose. (3) Crear pruebas de integración permanentes en `tests/integration/productos.test.js` reutilizando los casos ya verificados. Ejecutar pruebas y lint, y actualizar la documentación.

**Implementación:**
- Validación de enteros con `Number.isInteger` en el middleware y en el modelo (doble barrera).
- `toJSON: { versionKey: false }` en el esquema: `__v` se omite al convertir a JSON, pero se sigue guardando en MongoDB.
- 29 pruebas de integración: 8 casos exitosos, 20 errores de validación (16 parametrizados con `it.each`) y 1 de la validación del modelo.

**Problema encontrado y solución:**
- Al ejecutar `npm test`, todas las pruebas fallaban por *timeout* en el `beforeAll` de `tests/setup.js`. El mismo código funcionaba fuera de Jest.
- Diagnóstico paso a paso: (a) MongoDB en memoria arrancaba bien; (b) la conexión fallaba con `Missing required sub-document 'driver' in the client metadata document`; (c) el driver oficial de MongoDB también fallaba, sin usar Mongoose; (d) se confirmó que es un problema conocido del driver ≥ 7.6 bajo Jest (NODE-7832): el driver carga `os` con un `import()` dinámico que el entorno aislado de Jest bloquea.
- Solución: pasar `{ runtimeAdapters: { os } }` a `mongoose.connect` en `tests/setup.js`. Se eligió porque no requiere instalar ni fijar versiones de dependencias ni usar flags experimentales, y solo afecta a la configuración de las pruebas: ni el código de producción ni las verificaciones de las pruebas cambian.
- Se registró en CLAUDE.md (pendientes) para revisarlo antes de la entrega.

**Resultados:** 29 de 29 pruebas pasan. El lint del frontend pasa. El backend no tiene linter configurado; se verificó la sintaxis con `node --check`.

**Correcciones durante el proceso:**
- Los nombres de las pruebas parametrizadas se leían mal ("rechaza un producto nombre vacío"); se cambió la plantilla a "responde 400 si se envía …".
- Una ejecución de diagnóstico interrumpida dejó un proceso `mongod` abierto; se detuvo manualmente.

---

## Prompt 7: HU01, Registrar un producto (frontend)

**Etapa:** 1, HU01

**Prompt (resumen):** Implementar solo el frontend de HU01: formulario con nombre, precio, stock y stock mínimo; validación antes de enviar; POST a `/api/productos`; mensaje de éxito y limpieza del formulario ante 201; mensajes ante 400; aviso ante errores de conexión; evitar envíos duplicados. Interfaz sencilla, moderna y responsive con React y CSS. Pruebas de componentes. Sin modificar el backend, sin otras HU y sin dependencias nuevas.

**Implementación:**
- `services/api.js`: función `request()` común a toda la app y `crearProducto()`. Convierte cualquier falla en `ApiError` con el código HTTP (`status = 0` si no hubo conexión) y el mensaje del backend.
- `validations/producto.js`: validación pura con las mismas reglas que el backend (también rechaza decimales en stock) y conversión de texto a número (`aProductoApi`).
- `components/FormField.jsx`: campo reutilizable (etiqueta, input, ayuda y error) con atributos de accesibilidad (`aria-invalid`, `aria-describedby`). Se reutilizará en los formularios de HU03 y HU04.
- `components/ProductForm.jsx` + `.css`: formulario con estado, validación, envío y mensajes. Layout en grilla que pasa de 1 a 3 columnas según el ancho.
- `index.css`: variables de color y estilos compartidos (tarjeta, campos, botones, alertas).
- `App.jsx`: encabezado de la aplicación y el formulario.

**Decisiones tomadas:**
- Validación en el frontend para dar respuesta inmediata; el backend sigue siendo la validación definitiva.
- `noValidate` en el formulario: se usan mensajes propios en lugar de los globos nativos del navegador, para que sean uniformes y se puedan probar.
- Doble protección contra envíos duplicados: botón deshabilitado y una guarda en `handleSubmit`.
- Ante un error, los datos ingresados se conservan para que el usuario pueda corregirlos; ante un éxito, el formulario se limpia.
- Los errores múltiples del backend (unidos con ". ") se muestran como lista.
- Se agregaron pruebas de `api.js` (no solicitadas explícitamente) porque las pruebas del componente simulan la API: sin ellas, el manejo real de respuestas HTTP y de errores de conexión quedaba sin verificar.

**Verificación:**
- 24 de 24 pruebas del frontend pasan (18 del formulario, 5 de la API, 1 de App).
- Verificación de que las pruebas detectan errores: se introdujeron 5 fallas a propósito (aceptar precio 0, no limpiar el formulario, permitir envíos duplicados, no reactivar el botón, aceptar decimales en el stock). Cada una hizo fallar exactamente las pruebas correspondientes; luego se restauró el código original.
- Prueba de integración real frontend–backend: el preflight de CORS acepta `http://localhost:5173`, y las respuestas 201 y 400 tienen el formato que espera `api.js`.
- `npm run lint` y `npm run build`: sin errores.

**Correcciones durante el proceso:**
- El primer intento de verificación de fallas dio resultados inválidos porque PowerShell 5.1 leyó los archivos sin UTF-8 y corrompió los acentos. Se repitió con un script de Node que respeta UTF-8.
- Se eliminó un `className` duplicado en el campo nombre y se corrigió un comentario del CSS que no coincidía con el diseño (tres columnas, no dos).

---

## Prompt 8: HU02, Consultar productos (backend y frontend)

**Etapa:** 2, HU02

**Prompt (resumen):** Implementar `GET /api/productos` (200 con array, vacío si no hay productos, errores mediante el middleware existente) y una sección "Listado de productos" que muestre nombre, precio, stock y stock mínimo desde la API, con estados de carga, vacío y error. El listado debe actualizarse después de registrar un producto, sin duplicarlo. Pruebas de integración y de componentes. Reutilizar lo hecho en HU01 sin romperlo.

**Implementación (backend):**
- `listarProductos()` en el servicio: `Product.find()` con orden alfabético por nombre (`collation es`).
- `listar` en el controlador (200) y `router.get('/')` en las rutas. Sin try/catch: los errores llegan al `errorHandler` (500).
- 6 pruebas de integración: colección vacía, con productos, `_id` presente y sin `__v`, orden alfabético con mayúsculas y acentos, productos creados por POST, y error 500 simulado sin exponer detalles internos.

**Implementación (frontend):**
- `obtenerProductos()` en `api.js`, que reutiliza `request()` y `ApiError` de HU01.
- `hooks/useProductos.js`: hook que carga el listado y expone `productos`, `cargando`, `error` y `recargar`.
- `components/ProductList.jsx` + `.css`: componente de presentación con 4 estados (cargando, error, vacío y tabla), contador de productos y tabla que en pantallas angostas se muestra como tarjetas apiladas.
- `utils/formato.js`: `formatearPrecio()` con formato de moneda argentino (`$ 1.500,50`).
- `ProductForm`: nueva prop opcional `onProductoCreado`, llamada solo ante un registro exitoso.
- `App.jsx`: usa `useProductos` y conecta `ProductForm` (`onProductoCreado={recargar}`) con `ProductList`.

**Decisiones tomadas:**
- **Orden alfabético:** MongoDB no garantiza ningún orden si no se indica; un orden explícito hace que la respuesta sea predecible y fácil de consultar.
- **Recargar en lugar de agregar localmente:** después de registrar, se vuelve a pedir el listado completo y se reemplaza. Así no hay duplicados (aunque se recargue varias veces) y se muestra siempre lo que realmente hay en la base.
- **El estado "cargando" solo se muestra en la primera carga:** en las recargas posteriores se mantiene visible el listado actual hasta que llega el nuevo, para evitar parpadeos.
- **Componente de presentación + hook:** `ProductList` no pide datos, los recibe por props. Esto permite probar cada estado sin simular la API, y que App comparta el listado con el formulario.
- `formatearPrecio` se ubicó en `utils/` y no en el componente porque la regla `react-refresh` de ESLint advierte cuando un archivo de componente exporta otras funciones.
- No se agregaron botones de "reintentar" ni resaltado de stock bajo (este último corresponde a HU05).

**Verificación:**
- Backend: 35 de 35 pruebas (29 de HU01 + 6 de HU02).
- Frontend: 42 de 42 pruebas (App 5, ProductForm 20, ProductList 9, api 8), sin advertencias `act(...)` de React.
- Verificación de que las pruebas detectan errores: 5 fallas introducidas a propósito (sin orden en el backend, no recargar tras registrar, acumular en lugar de reemplazar, no mostrar el estado vacío, ignorar errores de la API). Todas fueron detectadas y los archivos se restauraron idénticos.
- Prueba HTTP real: `GET` vacío → `200 []`; con 3 productos → orden `azúcar, Café, Yerba`, sin `__v`, con CORS para `localhost:5173`.
- `npm run lint`, `npm run build` y `node --check` (backend): sin errores.

**Observaciones:**
- Se detectó que `backend/.env.example` (versionado) contiene `MONGODB_URI=mongodb+srv:` en lugar del valor vacío original. No contiene credenciales y se revisó el historial de Git: ningún commit incluye una URI con usuario o contraseña. Se dejó sin modificar a la espera de la decisión de la autora.
- **Corrección posterior:** a pedido de la autora, se corrigió `backend/.env.example` dejando `MONGODB_URI=` vacío como marcador de posición (se conservaron `PORT=3000` y `CLIENT_URL=http://localhost:5173`). Se verificó que el `.env` real sigue ignorado por Git, que nunca fue versionado y que no hay credenciales en el repositorio ni en su historial.

---

## Prompt 9: HU03, Registrar una venta (backend y frontend)

**Etapa:** 3, HU03

**Prompt (resumen):** Implementar `POST /api/productos/:id/venta` con body `{ cantidad }`: validar entero positivo, verificar que el producto exista y que haya stock, descontar el stock y evitar ventas por encima del stock incluso con solicitudes simultáneas (200, 400, 404, 409). En el frontend, registrar la venta desde el listado, con mensajes, actualización automática del listado y protección contra envíos repetidos. Pruebas de backend y frontend. Sin modificar HU01 ni HU02 más allá de lo necesario.

**Implementación (backend):**
- `validations/stock.validation.js`: `validarIdProducto` (ObjectId válido → si no, 400) y `validarCantidad` (entero > 0 → si no, 400). Reutilizables en HU04.
- `registrarVenta(id, cantidad)` en el servicio: un único `findOneAndUpdate({ _id, stock: { $gte: cantidad } }, { $inc: { stock: -cantidad } })`. Si no actualiza nada, consulta el producto para distinguir 404 (no existe) de 409 (stock insuficiente, con el stock disponible en el mensaje).
- `vender` en el controlador (200 con el producto actualizado) y `router.post('/:id/venta', validarIdProducto, validarCantidad, vender)`.
- `venta.test.js`: 20 pruebas de integración.

**Implementación (frontend):**
- `registrarVenta(id, cantidad)` en `api.js`, que reutiliza `request()` y `ApiError`.
- `validations/cantidad.js`: `validarCantidad(valor, { maximo })`, reutilizable en HU04.
- `components/SaleForm.jsx`: formulario de venta con `FormField` (de HU01), validación contra el stock visible, mensajes de error del servidor y guarda contra envíos duplicados.
- `ProductList.jsx`: columna «Acciones» con botón «Vender» por fila (deshabilitado con stock 0), formulario debajo de la fila, un solo formulario abierto a la vez y mensaje de confirmación. Nueva prop `onVentaRegistrada`.
- `App.jsx`: `onVentaRegistrada={recargar}`.
- Estilos: `boton--secundario` y `boton--chico` en `index.css`; formulario de venta y columna de acciones en `ProductList.css`, incluida la vista para pantallas angostas.

**Decisiones tomadas:**
- **Operación atómica para la concurrencia:** se descartó "leer → comparar → guardar" porque dos ventas simultáneas pueden leer el mismo stock y ambas "ver" unidades suficientes. Se comprobó experimentalmente (ver Verificación).
- **404 frente a 409:** cuando la operación atómica no actualiza nada se hace una segunda consulta para responder el código correcto. Esa consulta es solo informativa: la decisión de vender ya fue tomada de forma atómica.
- **Id inválido = 400 y no 404:** un id mal formado es un pedido incorrecto, no un producto inexistente.
- **Respuesta 200 con el producto actualizado:** el frontend muestra el stock restante en la confirmación.
- **Validación del máximo en el frontend:** se compara con el stock visible para avisar antes de enviar; el backend sigue siendo quien decide (409 si otro usuario vendió antes).
- **Venta desde la fila del listado:** se reutilizan los datos ya visibles y no se necesita un selector de productos.
- **Cambios en HU01/HU02 limitados a la integración:** `ProductList` recibe una prop nueva y una columna; 2 pruebas de HU02 se actualizaron solo para incluir la columna «Acciones» (no cambió lo que verifican).

**Verificación:**
- Backend: 55 de 55 pruebas (productos 35 + venta 20).
- Frontend: 71 de 71 pruebas (App 7, api 12, ProductForm 20, ProductList 16, SaleForm 16), sin advertencias `act(...)`.
- **Demostración de la concurrencia:** se reemplazó temporalmente el servicio por la versión ingenua (leer → comparar → guardar). En 3 de 3 ejecuciones, las 10 ventas simultáneas sobre un stock de 5 fueron **todas aceptadas** (200 ×10) y la prueba falló. Con la operación atómica se aceptan exactamente 5 y se rechazan 5.
- Verificación de que las pruebas detectan errores: 6 fallas en el frontend (no recargar, envíos duplicados, aceptar 0, no controlar el máximo, no avisar el éxito, permitir vender sin stock) y 2 en el backend (aceptar 0, no validar el id). Todas fueron detectadas y los archivos se restauraron idénticos.
- Prueba HTTP real: preflight CORS 204; venta 2 de 5 → 200 (stock 3); 10 de 3 → 409; 0 → 400; id inexistente → 404; id mal formado → 400; 20 ventas simultáneas sobre stock 3 → 3 aceptadas, 17 rechazadas, stock final 0.
- `npm run lint`, `npm run build` y `node --check` (backend): sin errores.

---

## Prompt 10: Error E11000 al registrar productos (índice `sku_1` obsoleto en Atlas)

**Etapa:** 3, revisión de HU03 (incidente en el entorno)

**Prompt (resumen):** Al registrar un producto desde el frontend, el backend mostraba `MongoServerError: E11000 duplicate key error collection: test.products index: sku_1 dup key: { sku: null }`, aunque el modelo no tiene campo `sku`. Investigar la causa, proponer la corrección, agregar pruebas y no realizar operaciones destructivas en Atlas sin autorización.

**Investigación:**
- `sku` no aparece en el código ni en ningún commit del historial. El esquema `Product` no declara índices.
- La URI del `.env` no indica un nombre de base, por lo que Mongoose usa la base por defecto `test`.
- Inspección de solo lectura en Atlas: `test.products` tenía los índices `_id_` y `sku_1` (`unique: true`, `background: true`), y 1 documento sin campo `sku`.
- **Causa:** el índice único trata el campo ausente como `null`. El primer producto ocupó ese valor y cualquier producto nuevo era rechazado como duplicado.
- **Origen:** la opción `background: true` la agregaban versiones antiguas de Mongoose (< 6). Lo más probable es que otro proyecto anterior, con un modelo `Product` y `sku` único, haya usado el mismo cluster y la base `test`. Mongoose 9 no elimina índices que no están en el esquema.

**Correcciones:**
- Se agregaron 3 pruebas de regresión en `productos.test.js`: registro de 5 productos seguidos, esquema sin índices propios y colección solo con `_id_`. Se comprobó que fallan con el mismo error exacto (`E11000 … sku_1 dup key: { sku: null }`) si se agrega un `sku` único al modelo.
- **Con autorización expresa de la autora**, se eliminó solo el índice `sku_1` de `test.products` con un script que verificaba cada paso y se detenía ante cualquier diferencia: estado inicial (2 índices, 1 documento) → `dropIndex('sku_1')` → solo queda `_id_` sin cambios, mismos documentos → inserción de 2 productos temporales (`__verificacion_1` y `__verificacion_2`) sin error y su eliminación por `_id` exacto → verificación final.
- No se modificaron la colección, los documentos existentes, el índice `_id_`, los archivos `.env` ni el código de la aplicación.

**Recomendación pendiente (decisión de la autora):** indicar una base de datos propia en la URI del `.env` (por ejemplo `/controlstock`) para no compartir la base `test` con otros proyectos.

**Resultados:** backend 58 de 58, frontend 71 de 71; lint, build y `node --check` sin errores.

---

## Prompt 11: HU04, Reponer stock (backend y frontend)

**Etapa:** 4, HU04

**Prompt (resumen):** Implementar un endpoint para reponer stock: cantidad entera positiva, incrementar sin reemplazar, validar que el producto exista y devolver errores claros. En el frontend, acción «Reponer stock» por producto, con actualización automática del listado y siguiendo los patrones de HU03. Pruebas de backend y frontend. Sin modificar HU01, HU02 ni HU03 y sin dependencias nuevas.

**Implementación (backend):**
- `reponerStock(id, cantidad)` en el servicio: `findByIdAndUpdate(id, { $inc: { stock: cantidad } })`; si no encuentra el producto, `AppError` 404.
- `reponer` en el controlador (200) y `router.post('/:id/reposicion', validarIdProducto, validarCantidad, reponer)`, reutilizando sin cambios las validaciones de HU03.
- `reposicion.test.js`: 19 pruebas de integración.

**Implementación (frontend):**
- `reponerStock(id, cantidad)` en `api.js`.
- `components/RestockForm.jsx`: mismo patrón que `SaleForm` (validación con `validarCantidad` sin máximo, errores del servidor y guarda contra envíos duplicados).
- `ProductList.jsx`: botón «Reponer stock» por fila (siempre habilitado), formulario debajo de la fila y mensaje de confirmación. El estado del formulario abierto pasó de un id de venta a `{ id, tipo }`, para que solo haya un formulario abierto entre venta y reposición. Nueva prop `onReposicionRegistrada`.
- `App.jsx`: `onReposicionRegistrada={recargar}`.
- `ProductList.css`: los estilos del formulario se comparten entre `.venta__*` (HU03) y `.operacion__*` (HU04); la fila del formulario se renombró a `listado__fila-operacion`. Los botones de acciones se reparten el ancho en pantallas angostas.

**Decisiones tomadas:**
- **`$inc` y no "leer → sumar → guardar":** es atómico, así que las reposiciones simultáneas no se pisan entre sí.
- **Sin máximo y siempre habilitado:** reponer un producto sin stock es el caso de uso principal.
- **Sin `upsert`:** reponer un id inexistente responde 404 y no crea un producto nuevo.
- **`RestockForm` como componente separado de `SaleForm`:** para no modificar HU03. Ambos comparten `FormField`, `validarCantidad` y los estilos. Unificarlos en un componente genérico queda como posible mejora futura.
- **Cambios mínimos en HU02/HU03:** una prueba de HU02 se adaptó porque comparaba el texto literal de la celda de acciones, que ahora tiene dos botones (se verifican los datos y los botones por separado). Las demás pruebas de HU01, HU02 y HU03 pasaron sin cambios.

**Verificación:**
- Backend: 77 de 77 (productos 38, venta 20, reposición 19).
- Frontend: 99 de 99 (App 9, ProductForm 20, ProductList 23, SaleForm 16, RestockForm 16, api 15), sin advertencias `act(...)`.
- **Demostración de la concurrencia:** con la versión ingenua (leer → sumar → guardar), 10 reposiciones simultáneas de 3 sobre stock 0 dejaron el stock en **6** en lugar de **30** (se perdieron 8 actualizaciones). Con `$inc`: 30.
- Verificación de que las pruebas detectan errores: 3 fallas en el backend (reemplazar con `$set`, leer → sumar → guardar, `upsert`) y 5 en el frontend (no recargar, aplicar el máximo de la venta, envíos duplicados, deshabilitar sin stock, avisar como venta). Todas fueron detectadas y los archivos se restauraron idénticos.
- Prueba HTTP real: preflight CORS 204; reponer 10 sobre stock 0 → 200 (10); reponer 5 → 15; -1 → 400; id inexistente → 404; id mal formado → 400; 20 reposiciones de 2 y 10 ventas de 1 simultáneas sobre 15 → todas 200, stock final 45 (correcto).
- `npm run lint`, `npm run build` y `node --check` (backend): sin errores.

---

## Prompt 12: HU05, Consultar productos con stock bajo (backend y frontend)

**Etapa:** 5, HU05

**Prompt (resumen):** Implementar un endpoint GET para consultar los productos con stock bajo, considerando stock bajo cuando `stock <= stockMinimo`, con el filtrado hecho en MongoDB. En el frontend, una sección identificable «Productos con stock bajo» con nombre, precio, stock actual y stock mínimo; un mensaje claro si no hay alertas, y actualización tras ventas y reposiciones. Solo pruebas esenciales, sin dependencias nuevas, sin refactorizaciones ni mejoras opcionales.

**Revisión de Claude antes de implementar:** el CLAUDE.md decía `stock < stockMinimo` (estrictamente menor), tanto en las reglas de negocio como en las decisiones confirmadas. Se aplicó el criterio del prompt (`<=`), se actualizó el CLAUDE.md y se informó la diferencia a la autora.

**Implementación (backend):**
- `listarStockBajo()` en el servicio: `Product.find({ $expr: { $lte: ['$stock', '$stockMinimo'] } })`, ordenado por nombre con collation `es`.
- `listarStockBajo` en el controlador (200) y `router.get('/stock-bajo', ...)`, declarada antes de las rutas con `:id`.
- `stockBajo.test.js`: 4 pruebas de integración.

**Implementación (frontend):**
- `obtenerProductosStockBajo()` en `api.js`.
- `hooks/useStockBajo.js`: mismo patrón que `useProductos`.
- `components/LowStockList.jsx` y `.css`: componente de presentación con los estados cargando, error, sin alertas y tabla. Reutiliza los estilos de tabla del listado; agrega un borde de advertencia y resalta el stock actual.
- `App.jsx`: `actualizarDatos()` vuelve a pedir el listado y el stock bajo después de registrar un producto, una venta o una reposición.

**Decisiones tomadas:**
- **Filtrar en MongoDB con `$expr`:** la condición compara dos campos del mismo documento, algo que un filtro común (`{ stock: { $lte: 5 } }`) no permite.
- **Actualizar también al registrar un producto:** un producto nuevo puede crearse con stock bajo (por ejemplo, stock 2 y mínimo 5).
- **Sección debajo del listado:** no cambia la posición del formulario ni del listado de historias anteriores.
- **Hook propio (`useStockBajo`)** en lugar de generalizar `useProductos`, para no modificar HU02.

**Cambios en historias anteriores:** `App.test.jsx` simula la nueva función de API (por defecto sin alertas) para que las pruebas existentes no hagan peticiones reales. No se modificó ninguna prueba ni componente de HU01 a HU04.

**Verificación:**
- Backend: 81 de 81 (productos 38, venta 20, reposición 19, stock bajo 4).
- Frontend: 103 de 103 (App 10, ProductForm 20, ProductList 23, SaleForm 16, RestockForm 16, LowStockList 3, api 15), sin advertencias `act(...)`.
- Verificación de que las pruebas detectan errores: con `$lt` (estrictamente menor) en lugar de `$lte` fallan 2 pruebas del backend; si `App` no recarga el stock bajo, falla la prueba de HU05 de `App`. Los archivos se restauraron idénticos.
- `npm run lint` y `npm run build`: sin errores.
