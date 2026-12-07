const Product = require('../models/Product');

/**
 * Registra un producto nuevo en la base de datos.
 *
 * Solo se toman los cuatro campos permitidos: si el cliente envía otros
 * (por ejemplo "_id"), se ignoran. Así nadie puede alterar datos que
 * no le corresponde definir.
 */
async function crearProducto({ nombre, precio, stock, stockMinimo }) {
  return Product.create({ nombre, precio, stock, stockMinimo });
}

module.exports = { crearProducto };
