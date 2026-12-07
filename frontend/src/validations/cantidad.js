/**
 * Validación de una cantidad de unidades (HU03: venta; HU04: reposición).
 *
 * Mismas reglas que el backend: número entero mayor que cero.
 * Opcionalmente, un máximo (por ejemplo, el stock disponible al vender;
 * la reposición no usa máximo).
 *
 * @param {string} valor - texto del input
 * @param {{ maximo?: number }} opciones
 * @returns {string|null} mensaje de error o null si es válida
 */
export function validarCantidad(valor, { maximo } = {}) {
  if (valor.trim() === '') {
    return 'La cantidad es obligatoria';
  }

  const numero = Number(valor);
  if (!Number.isFinite(numero)) {
    return 'La cantidad debe ser un número';
  }
  if (!Number.isInteger(numero)) {
    return 'La cantidad debe ser un número entero';
  }
  if (numero <= 0) {
    return 'La cantidad debe ser mayor que cero';
  }
  if (maximo !== undefined && numero > maximo) {
    return `No hay stock suficiente: hay ${maximo} disponibles`;
  }
  return null;
}
