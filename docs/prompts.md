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
