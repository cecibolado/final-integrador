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

/**
 * GET /api/productos
 *
 * Responde con 200 (OK) y el array de productos (vacío si no hay ninguno).
 * Si la base de datos falla, el error llega al errorHandler y responde 500.
 */
async function listar(req, res) {
  const productos = await productService.listarProductos();
  res.status(200).json(productos);
}

/**
 * POST /api/productos/:id/venta
 *
 * Recibe { cantidad } (ya validada) y responde 200 con el producto
 * actualizado. Los casos 404 (no existe) y 409 (stock insuficiente)
 * los lanza el servicio como AppError y los responde el errorHandler.
 */
async function vender(req, res) {
  const producto = await productService.registrarVenta(req.params.id, req.body.cantidad);
  res.status(200).json(producto);
}

/**
 * POST /api/productos/:id/reposicion
 *
 * Recibe { cantidad } (ya validada) y responde 200 con el producto
 * actualizado. Si el producto no existe, el servicio lanza un AppError 404.
 */
async function reponer(req, res) {
  const producto = await productService.reponerStock(req.params.id, req.body.cantidad);
  res.status(200).json(producto);
}

/**
 * GET /api/productos/stock-bajo
 *
 * Responde 200 con los productos cuyo stock es menor o igual al stock
 * mínimo (array vacío si no hay ninguno). Un fallo de la base responde 500.
 */
async function listarStockBajo(req, res) {
  const productos = await productService.listarStockBajo();
  res.status(200).json(productos);
}

module.exports = { crear, listar, vender, reponer, listarStockBajo };
