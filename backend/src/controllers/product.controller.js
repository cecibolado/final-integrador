const productService = require('../services/product.service');

/**
 * POST /api/productos
 *
 * Recibe los datos (ya validados por el middleware), pide al servicio que
 * guarde el producto y responde con 201 (Created) y el producto creado.
 *
 * No necesita try/catch: en Express 5, si una función async lanza un error,
 * este se envía automáticamente al manejador de errores (errorHandler).
 */
async function crear(req, res) {
  const producto = await productService.crearProducto(req.body);
  res.status(201).json(producto);
}

module.exports = { crear };
