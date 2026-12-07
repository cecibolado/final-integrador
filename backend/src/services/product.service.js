const Product = require('../models/Product');
const AppError = require('../utils/AppError');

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

/**
 * Devuelve todos los productos, ordenados alfabéticamente por nombre.
 *
 * - Si no hay productos, find() devuelve un array vacío (no es un error).
 * - collation 'es' ordena según las reglas del español: ignora mayúsculas
 *   y acentos al comparar ("árbol" queda junto a "arroz", no al final).
 * - El orden explícito hace que la respuesta sea siempre la misma:
 *   MongoDB no garantiza ningún orden si no se le indica.
 */
async function listarProductos() {
  return Product.find().collation({ locale: 'es' }).sort({ nombre: 1 });
}

/**
 * HU03: registra una venta descontando `cantidad` unidades del stock.
 *
 * La verificación y el descuento se hacen en UNA sola operación atómica
 * de MongoDB (findOneAndUpdate):
 *
 *   "buscá el producto con este _id Y con stock >= cantidad,
 *    y si lo encontrás, restale cantidad al stock"
 *
 * ¿Por qué no leer el producto, comparar y después guardar? Porque entre
 * la lectura y el guardado otra venta simultánea podría descontar el
 * mismo stock, y ambas "verían" unidades suficientes: el stock quedaría
 * negativo. Con la operación atómica, MongoDB garantiza que la condición
 * y la resta ocurren juntas, sin que otra operación se intercale.
 *
 * @returns {Promise<object>} el producto con el stock ya actualizado
 * @throws {AppError} 404 si el producto no existe; 409 si no hay stock suficiente
 */
async function registrarVenta(id, cantidad) {
  const producto = await Product.findOneAndUpdate(
    { _id: id, stock: { $gte: cantidad } },
    { $inc: { stock: -cantidad } },
    { returnDocument: 'after' } // devuelve el documento DESPUÉS de actualizarlo
  );

  if (producto) {
    return producto;
  }

  // No se actualizó nada: hay que averiguar por qué, para responder el código correcto
  const existente = await Product.findById(id);
  if (!existente) {
    throw new AppError('El producto no existe', 404);
  }
  throw new AppError(
    `Stock insuficiente: se intentó vender ${cantidad} y hay ${existente.stock} disponibles`,
    409
  );
}

/**
 * HU04: repone stock sumando `cantidad` unidades al stock actual.
 *
 * Se usa el operador $inc de MongoDB, que SUMA al valor guardado
 * (no lo reemplaza). Al ser una operación atómica, si llegan varias
 * reposiciones al mismo tiempo todas se suman correctamente; con
 * "leer -> sumar -> guardar" una podría pisar a la otra.
 *
 * A diferencia de la venta, no hay condición de stock: siempre se
 * puede reponer (incluso un producto con stock 0).
 *
 * @returns {Promise<object>} el producto con el stock ya actualizado
 * @throws {AppError} 404 si el producto no existe
 */
async function reponerStock(id, cantidad) {
  const producto = await Product.findByIdAndUpdate(
    id,
    { $inc: { stock: cantidad } },
    { returnDocument: 'after' }
  );

  if (!producto) {
    throw new AppError('El producto no existe', 404);
  }
  return producto;
}

/**
 * HU05: devuelve los productos con stock bajo (stock <= stockMinimo),
 * ordenados alfabéticamente por nombre igual que el listado general.
 *
 * El filtro lo hace MongoDB: solo viajan al servidor (y al cliente) los
 * productos que cumplen la condición, no el catálogo completo.
 *
 * Se usa $expr porque la condición compara DOS CAMPOS del mismo documento
 * (stock contra stockMinimo). Un filtro común como { stock: { $lte: 5 } }
 * solo puede comparar un campo con un valor fijo.
 */
async function listarStockBajo() {
  return Product.find({ $expr: { $lte: ['$stock', '$stockMinimo'] } })
    .collation({ locale: 'es' })
    .sort({ nombre: 1 });
}

module.exports = { crearProducto, listarProductos, registrarVenta, reponerStock, listarStockBajo };
