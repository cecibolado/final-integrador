const express = require('express');
const cors = require('cors');
const productRoutes = require('./routes/product.routes');
const { notFound, errorHandler } = require('./middlewares/errorHandler');

/**
 * Configuración de la aplicación Express.
 *
 * Este archivo NO conecta a la base de datos ni llama a listen():
 * así las pruebas pueden importar la app y usarla con una base en memoria.
 */
const app = express();

// Solo se aceptan peticiones desde la URL del frontend
app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173' }));

// Convierte el body JSON de las peticiones en un objeto (req.body)
app.use(express.json());

// Rutas de la API
app.use('/api/productos', productRoutes);

// Rutas inexistentes y manejo de errores: siempre al final
app.use(notFound);
app.use(errorHandler);

module.exports = app;
