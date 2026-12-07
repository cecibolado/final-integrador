const mongoose = require('mongoose');
const AppError = require('../utils/AppError');

/**
 * Validaciones para las operaciones de stock sobre un producto existente
 * (HU03: venta; reutilizables en HU04: reposición).
 */

/**
 * Middleware que valida el :id de la URL.
 *
 * Un id de MongoDB (ObjectId) tiene 24 caracteres hexadecimales.
 * Si el formato es inválido se responde 400 sin consultar la base:
 * no es que el producto no exista (404), sino que el pedido está mal formado.
 */
function validarIdProducto(req, res, next) {
  if (!mongoose.isObjectIdOrHexString(req.params.id)) {
    return next(new AppError('El id del producto no es válido', 400));
  }
  next();
}

/**
 * Middleware que valida la cantidad enviada en el body: { "cantidad": 3 }.
 *
 * Debe ser un número entero mayor que cero. Number.isInteger descarta
 * textos ("3"), booleanos, decimales (2.5), NaN e Infinity.
 */
function validarCantidad(req, res, next) {
  const body = req.body;
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    return next(new AppError('Debe enviar la cantidad en formato JSON', 400));
  }

  const { cantidad } = body;
  if (!Number.isInteger(cantidad) || cantidad <= 0) {
    return next(new AppError('La cantidad debe ser un número entero mayor que cero', 400));
  }

  next();
}

module.exports = { validarIdProducto, validarCantidad };
