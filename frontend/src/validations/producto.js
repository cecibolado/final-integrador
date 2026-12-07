/**
 * Validación del formulario de producto (HU01).
 *
 * Aplica las mismas reglas que el backend, para avisar al usuario
 * antes de enviar la petición. El backend vuelve a validar siempre:
 * la validación del frontend mejora la experiencia, pero no reemplaza
 * a la del servidor.
 *
 * Los valores llegan como texto (así los entregan los <input>).
 */

/**
 * Valida un campo numérico.
 * @returns {string|null} mensaje de error o null si es válido
 */
function validarNumero(valor, { etiqueta, entero, minimo, mayorQue }) {
  if (valor.trim() === '') {
    return `${etiqueta} es obligatorio`;
  }

  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    return `${etiqueta} debe ser un número`;
  }
  if (entero && !Number.isInteger(numero)) {
    return `${etiqueta} debe ser un número entero`;
  }
  if (mayorQue !== undefined && numero <= mayorQue) {
    return `${etiqueta} debe ser mayor que ${mayorQue}`;
  }
  if (minimo !== undefined && numero < minimo) {
    return `${etiqueta} no puede ser negativo`;
  }
  return null;
}

/**
 * Valida todos los campos del producto.
 * @param {{ nombre: string, precio: string, stock: string, stockMinimo: string }} valores
 * @returns {object} errores por campo; vacío si todo es válido
 */
export function validarProducto(valores) {
  const errores = {};

  if (valores.nombre.trim() === '') {
    errores.nombre = 'El nombre es obligatorio';
  }

  const errorPrecio = validarNumero(valores.precio, { etiqueta: 'El precio', mayorQue: 0 });
  if (errorPrecio) errores.precio = errorPrecio;

  const errorStock = validarNumero(valores.stock, { etiqueta: 'El stock', entero: true, minimo: 0 });
  if (errorStock) errores.stock = errorStock;

  const errorStockMinimo = validarNumero(valores.stockMinimo, {
    etiqueta: 'El stock mínimo',
    entero: true,
    minimo: 0,
  });
  if (errorStockMinimo) errores.stockMinimo = errorStockMinimo;

  return errores;
}

/**
 * Convierte los valores del formulario (texto) al formato que espera la API.
 */
export function aProductoApi(valores) {
  return {
    nombre: valores.nombre.trim(),
    precio: Number(valores.precio),
    stock: Number(valores.stock),
    stockMinimo: Number(valores.stockMinimo),
  };
}
