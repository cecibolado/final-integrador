const AppError = require('../utils/AppError');

/**
 * Indica si un valor es un número válido (descarta textos, booleanos,
 * null, NaN e Infinity).
 */
function esNumero(valor) {
  return typeof valor === 'number' && Number.isFinite(valor);
}

/**
 * Middleware que valida los datos para registrar un producto.
 *
 * Se ejecuta ANTES del controlador. Si encuentra errores, corta la
 * petición con un 400 y no se llega a consultar la base de datos.
 *
 * ¿Por qué validar aquí si el modelo ya tiene reglas? Porque Mongoose
 * intenta "convertir" los valores: aceptaría "precio": "10" (texto) o
 * "precio": true (lo convierte en 1). Aquí exigimos que los tipos sean
 * exactamente los correctos.
 */
function validarProducto(req, res, next) {
  // En Express 5, si la petición no trae body, req.body es undefined
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return next(new AppError('Debe enviar los datos del producto en formato JSON', 400));
  }

  const { nombre, precio, stock, stockMinimo } = body;
  const errores = [];

  if (typeof nombre !== 'string' || nombre.trim() === '') {
    errores.push('El nombre es obligatorio y no puede estar vacío');
  }

  if (!esNumero(precio) || precio <= 0) {
    errores.push('El precio debe ser un número mayor que cero');
  }

  // El stock se cuenta en unidades: debe ser entero (Number.isInteger descarta 2.5)
  if (!Number.isInteger(stock) || stock < 0) {
    errores.push('El stock debe ser un número entero mayor o igual a cero');
  }

  if (!Number.isInteger(stockMinimo) || stockMinimo < 0) {
    errores.push('El stock mínimo debe ser un número entero mayor o igual a cero');
  }

  // Se informan todos los errores juntos para que el usuario los corrija de una vez
  if (errores.length > 0) {
    return next(new AppError(errores.join('. '), 400));
  }

  next();
}

module.exports = { validarProducto };
