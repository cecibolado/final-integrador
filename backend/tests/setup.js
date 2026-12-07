const os = require('os');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');

/**
 * Configuración común a todas las pruebas de integración.
 *
 * - beforeAll: levanta una base MongoDB en memoria y conecta Mongoose.
 * - afterEach: vacía todas las colecciones para que cada prueba sea independiente.
 * - afterAll: desconecta y detiene la base en memoria.
 *
 * Las pruebas NUNCA usan la base de MongoDB Atlas.
 */
let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();

  // Compatibilidad del driver de MongoDB (>= 7.6) con Jest:
  // el driver carga el módulo "os" con un import() dinámico que el entorno
  // aislado de Jest bloquea; sin "os", envía datos de conexión incompletos y
  // MongoDB rechaza la conexión ("Missing required sub-document 'driver'").
  // Pasarle "os" explícitamente evita ese import(). Solo afecta a las pruebas.
  // Problema conocido del driver: NODE-7832.
  await mongoose.connect(mongoServer.getUri(), { runtimeAdapters: { os } });
});

afterEach(async () => {
  const collections = Object.values(mongoose.connection.collections);
  for (const collection of collections) {
    await collection.deleteMany({});
  }
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});
