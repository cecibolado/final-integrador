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
