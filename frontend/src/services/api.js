/**
 * Capa de acceso a la API del backend.
 *
 * Todas las llamadas HTTP del frontend se centralizan en este archivo.
 * Los componentes no usan fetch directamente: llaman a estas funciones.
 */
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export const MENSAJE_SIN_CONEXION =
  'No se pudo conectar con el servidor. Verifique que el backend esté en ejecución e intente nuevamente.';

/**
 * Error de la API con el código HTTP de la respuesta.
 * status = 0 indica que no hubo respuesta (error de conexión).
 */
export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

/**
 * Realiza una petición a la API y devuelve el cuerpo de la respuesta.
 *
 * - Si no hay conexión con el servidor, lanza ApiError con status 0.
 * - Si el servidor responde con error (4xx/5xx), lanza ApiError con el
 *   mensaje que envía el backend en { "error": "..." }.
 */
async function request(ruta, opciones = {}) {
  let respuesta;
  try {
    respuesta = await fetch(`${API_URL}${ruta}`, {
      ...opciones,
      headers: { 'Content-Type': 'application/json', ...opciones.headers },
    });
  } catch {
    // fetch solo falla así cuando no llega a obtener respuesta (servidor caído, sin red)
    throw new ApiError(MENSAJE_SIN_CONEXION, 0);
  }

  // La respuesta podría no ser JSON (por ejemplo, una página de error de un proxy)
  const datos = await respuesta.json().catch(() => null);

  if (!respuesta.ok) {
    const mensaje = datos?.error || `Error inesperado del servidor (código ${respuesta.status})`;
    throw new ApiError(mensaje, respuesta.status);
  }

  return datos;
}

/**
 * HU01: registra un producto.
 * @param {{ nombre: string, precio: number, stock: number, stockMinimo: number }} producto
 * @returns {Promise<object>} el producto creado (con su _id)
 */
export function crearProducto(producto) {
  return request('/productos', {
    method: 'POST',
    body: JSON.stringify(producto),
  });
}

/**
 * HU02: obtiene todos los productos.
 * @returns {Promise<object[]>} array de productos (vacío si no hay ninguno)
 */
export function obtenerProductos() {
  return request('/productos');
}

/**
 * HU03: registra la venta de un producto (descuenta del stock).
 * @param {string} id - _id del producto
 * @param {number} cantidad - unidades vendidas (entero > 0)
 * @returns {Promise<object>} el producto con el stock actualizado
 */
export function registrarVenta(id, cantidad) {
  return request(`/productos/${encodeURIComponent(id)}/venta`, {
    method: 'POST',
    body: JSON.stringify({ cantidad }),
  });
}

/**
 * HU04: repone stock de un producto (suma al stock actual).
 * @param {string} id - _id del producto
 * @param {number} cantidad - unidades a reponer (entero > 0)
 * @returns {Promise<object>} el producto con el stock actualizado
 */
export function reponerStock(id, cantidad) {
  return request(`/productos/${encodeURIComponent(id)}/reposicion`, {
    method: 'POST',
    body: JSON.stringify({ cantidad }),
  });
}

/**
 * HU05: obtiene los productos con stock bajo (stock <= stockMinimo).
 * El filtrado lo hace el backend; aquí solo se recibe el resultado.
 * @returns {Promise<object[]>} array de productos (vacío si no hay alertas)
 */
export function obtenerProductosStockBajo() {
  return request('/productos/stock-bajo');
}
