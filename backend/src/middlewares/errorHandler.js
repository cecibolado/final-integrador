const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

/**
 * Se ejecuta cuando ninguna ruta coincidió con la petición.
 * Genera un error 404 y lo deriva al manejador de errores.
 */
function notFound(req, res, next) {
  next(new AppError(`Ruta no encontrada: ${req.method} ${req.originalUrl}`, 404));
}

/**
 * Manejador centralizado de errores.
 *
 * Express lo reconoce como manejador de errores porque recibe 4 parámetros.
 * Traduce cada tipo de error a un código HTTP y responde siempre con el
 * mismo formato: { "error": "mensaje" }.
 */
// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  // Errores propios de la aplicación (lanzados desde servicios o validaciones)
  if (err instanceof AppError) {
    return res.status(err.statusCode).json({ error: err.message });
  }

  // Errores de validación del esquema de Mongoose
  if (err instanceof mongoose.Error.ValidationError) {
    const mensajes = Object.values(err.errors).map((e) => e.message);
    return res.status(400).json({ error: mensajes.join('. ') });
  }

  // Id con formato inválido (ej.: "abc" en lugar de un ObjectId)
  if (err instanceof mongoose.Error.CastError) {
    return res.status(400).json({ error: `Valor inválido para ${err.path}` });
  }

  // JSON mal formado en el body de la petición
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'El cuerpo de la petición no es un JSON válido' });
  }

  // Cualquier otro error: no se exponen detalles internos al cliente
  console.error(err);
  return res.status(500).json({ error: 'Error interno del servidor' });
}

module.exports = { notFound, errorHandler };
