import { crearProducto, ApiError, API_URL, MENSAJE_SIN_CONEXION } from './api';

/**
 * Pruebas de la capa de API.
 *
 * Se reemplaza fetch (la función del navegador que hace peticiones HTTP)
 * por una simulación, para verificar cómo api.js traduce cada respuesta.
 */

// Crea una respuesta simulada con el formato de fetch
function respuesta(status, cuerpo) {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => (cuerpo === undefined ? Promise.reject(new SyntaxError()) : Promise.resolve(cuerpo)),
  };
}

const producto = { nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3 };

beforeEach(() => {
  vi.stubGlobal('fetch', vi.fn());
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('crearProducto', () => {
  it('hace un POST a /productos con el producto en formato JSON', async () => {
    fetch.mockResolvedValue(respuesta(201, { _id: '1', ...producto }));

    await crearProducto(producto);

    expect(fetch).toHaveBeenCalledWith(`${API_URL}/productos`, {
      method: 'POST',
      body: JSON.stringify(producto),
      headers: { 'Content-Type': 'application/json' },
    });
  });

  it('devuelve el producto creado cuando el servidor responde 201', async () => {
    fetch.mockResolvedValue(respuesta(201, { _id: '1', ...producto }));

    await expect(crearProducto(producto)).resolves.toEqual({ _id: '1', ...producto });
  });

  it('lanza ApiError con el mensaje del backend cuando responde 400', async () => {
    fetch.mockResolvedValue(respuesta(400, { error: 'El precio debe ser un número mayor que cero' }));

    const error = await crearProducto(producto).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(400);
    expect(error.message).toBe('El precio debe ser un número mayor que cero');
  });

  it('lanza ApiError con un mensaje genérico si la respuesta de error no es JSON', async () => {
    fetch.mockResolvedValue(respuesta(502, undefined));

    const error = await crearProducto(producto).catch((e) => e);

    expect(error.status).toBe(502);
    expect(error.message).toBe('Error inesperado del servidor (código 502)');
  });

  it('lanza ApiError con status 0 cuando no hay conexión con el servidor', async () => {
    fetch.mockRejectedValue(new TypeError('Failed to fetch'));

    const error = await crearProducto(producto).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(0);
    expect(error.message).toBe(MENSAJE_SIN_CONEXION);
  });
});
