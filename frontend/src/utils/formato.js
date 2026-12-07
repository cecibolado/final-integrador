// Formato de moneda argentino: 1500.5 -> "$ 1.500,50"
const formatoPrecio = new Intl.NumberFormat('es-AR', { style: 'currency', currency: 'ARS' });

/**
 * Da formato de moneda a un precio para mostrarlo en pantalla.
 * @param {number} valor
 * @returns {string}
 */
export function formatearPrecio(valor) {
  return formatoPrecio.format(valor);
}
