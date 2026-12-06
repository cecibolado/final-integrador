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
  await mongoose.connect(mongoServer.getUri());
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
