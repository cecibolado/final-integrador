/**
 * Error de la aplicación con código HTTP asociado.
 *
 * Permite que los servicios indiquen QUÉ salió mal y con QUÉ código
 * responder, sin conocer los objetos req/res de Express.
 *
 * Ejemplo: throw new AppError('Stock insuficiente', 409);
 */
class AppError extends Error {
  constructor(message, statusCode) {
    super(message);
    this.name = 'AppError';
    this.statusCode = statusCode;
  }
}

module.exports = AppError;
