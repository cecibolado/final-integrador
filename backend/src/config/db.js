const mongoose = require('mongoose');

/**
 * Conecta Mongoose a la base de datos indicada por la URI.
 * La URI se recibe como parámetro (no se lee aquí de process.env)
 * para que la función sea reutilizable y fácil de probar.
 */
async function connectDB(uri) {
  if (!uri) {
    throw new Error('Falta la variable de entorno MONGODB_URI');
  }
  await mongoose.connect(uri);
  console.log('Conectado a MongoDB');
}

module.exports = connectDB;
