const { Router } = require('express');
const productController = require('../controllers/product.controller');
const { validarProducto } = require('../validations/product.validation');
const { validarIdProducto, validarCantidad } = require('../validations/stock.validation');

const router = Router();

/**
 * Las rutas son relativas a /api/productos (definido en app.js).
 *
 * Cada petición pasa por las funciones en orden.
 */

// HU01: validarProducto (400 si hay errores) -> crear (201)
router.post('/', validarProducto, productController.crear);

// HU02: listar (200). No recibe datos del cliente, por eso no necesita validación.
router.get('/', productController.listar);

// HU05: listarStockBajo (200). Se declara antes que las rutas con :id para que
// "stock-bajo" nunca se interprete como el id de un producto.
router.get('/stock-bajo', productController.listarStockBajo);

// HU03: validarIdProducto (400) -> validarCantidad (400) -> vender (200, 404 o 409)
router.post('/:id/venta', validarIdProducto, validarCantidad, productController.vender);

// HU04: mismas validaciones que la venta -> reponer (200 o 404)
router.post('/:id/reposicion', validarIdProducto, validarCantidad, productController.reponer);

module.exports = router;
