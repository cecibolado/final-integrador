const { Router } = require('express');
const productController = require('../controllers/product.controller');
const { validarProducto } = require('../validations/product.validation');

const router = Router();

/**
 * Las rutas son relativas a /api/productos (definido en app.js).
 *
 * Cada petición pasa por las funciones en orden:
 *   1. validarProducto -> si hay errores, responde 400 y se detiene.
 *   2. productController.crear -> guarda y responde 201.
 */
router.post('/', validarProducto, productController.crear);

module.exports = router;
