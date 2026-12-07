import {
  crearProducto,
  obtenerProductos,
  registrarVenta,
  reponerStock,
  ApiError,
  API_URL,
  MENSAJE_SIN_CONEXION,
} from './api';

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

describe('obtenerProductos', () => {
  it('hace un GET a /productos y devuelve el array de productos', async () => {
    const lista = [{ _id: '1', ...producto }];
    fetch.mockResolvedValue(respuesta(200, lista));

    const resultado = await obtenerProductos();

    expect(fetch).toHaveBeenCalledWith(`${API_URL}/productos`, {
      headers: { 'Content-Type': 'application/json' },
    });
    expect(resultado).toEqual(lista);
  });

  it('devuelve un array vacío cuando no hay productos', async () => {
    fetch.mockResolvedValue(respuesta(200, []));

    await expect(obtenerProductos()).resolves.toEqual([]);
  });

  it('lanza ApiError con el mensaje del backend cuando responde 500', async () => {
    fetch.mockResolvedValue(respuesta(500, { error: 'Error interno del servidor' }));

    const error = await obtenerProductos().catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(500);
    expect(error.message).toBe('Error interno del servidor');
  });
});

describe('registrarVenta', () => {
  it('hace un POST a /productos/:id/venta con la cantidad en el body', async () => {
    fetch.mockResolvedValue(respuesta(200, { _id: 'abc', ...producto, stock: 7 }));

    const resultado = await registrarVenta('abc', 3);

    expect(fetch).toHaveBeenCalledWith(`${API_URL}/productos/abc/venta`, {
      method: 'POST',
      body: JSON.stringify({ cantidad: 3 }),
      headers: { 'Content-Type': 'application/json' },
    });
    expect(resultado.stock).toBe(7);
  });

  it.each([
    [400, 'La cantidad debe ser un número entero mayor que cero'],
    [404, 'El producto no existe'],
    [409, 'Stock insuficiente: se intentó vender 20 y hay 10 disponibles'],
  ])('lanza ApiError con status %i y el mensaje del backend', async (status, mensaje) => {
    fetch.mockResolvedValue(respuesta(status, { error: mensaje }));

    const error = await registrarVenta('abc', 20).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(status);
    expect(error.message).toBe(mensaje);
  });
});

describe('reponerStock', () => {
  it('hace un POST a /productos/:id/reposicion con la cantidad en el body', async () => {
    fetch.mockResolvedValue(respuesta(200, { _id: 'abc', ...producto, stock: 15 }));

    const resultado = await reponerStock('abc', 5);

    expect(fetch).toHaveBeenCalledWith(`${API_URL}/productos/abc/reposicion`, {
      method: 'POST',
      body: JSON.stringify({ cantidad: 5 }),
      headers: { 'Content-Type': 'application/json' },
    });
    expect(resultado.stock).toBe(15);
  });

  it.each([
    [400, 'La cantidad debe ser un número entero mayor que cero'],
    [404, 'El producto no existe'],
  ])('lanza ApiError con status %i y el mensaje del backend', async (status, mensaje) => {
    fetch.mockResolvedValue(respuesta(status, { error: mensaje }));

    const error = await reponerStock('abc', 5).catch((e) => e);

    expect(error).toBeInstanceOf(ApiError);
    expect(error.status).toBe(status);
    expect(error.message).toBe(mensaje);
  });
});
