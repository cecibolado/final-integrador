// Carga las variables del archivo .env en process.env (debe ir primero)
require('dotenv').config({ quiet: true });

const app = require('./app');
const connectDB = require('./config/db');

const PORT = process.env.PORT || 3000;

/**
 * Punto de entrada: primero conecta a la base de datos y,
 * solo si la conexión fue exitosa, levanta el servidor HTTP.
 */
async function start() {
  try {
    await connectDB(process.env.MONGODB_URI);
    app.listen(PORT, () => {
      console.log(`Servidor escuchando en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('No se pudo iniciar el servidor:', error.message);
    process.exit(1);
  }
}

start();
