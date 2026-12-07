const request = require('supertest');
const app = require('../../src/app');
const Product = require('../../src/models/Product');
const productService = require('../../src/services/product.service');

/**
 * Pruebas de integración de HU05: Consultar productos con stock bajo.
 *
 * GET /api/productos/stock-bajo
 * Criterio: stock bajo cuando stock <= stockMinimo.
 */

const consultar = () => request(app).get('/api/productos/stock-bajo');

const crear = (nombre, stock, stockMinimo) =>
  Product.create({ nombre, precio: 1000, stock, stockMinimo });

describe('GET /api/productos/stock-bajo (HU05: Consultar productos con stock bajo)', () => {
  afterEach(() => {
    jest.restoreAllMocks();
  });

  it('devuelve solo los productos con stock menor o igual al mínimo, ordenados por nombre', async () => {
    await crear('Yerba', 2, 5); // menor que el mínimo  -> incluido
    await crear('Café', 3, 3); // igual al mínimo       -> incluido
    await crear('Arroz', 0, 4); // sin stock            -> incluido
    await crear('Azúcar', 10, 3); // mayor que el mínimo -> excluido
    await crear('Harina', 4, 3); // apenas por encima   -> excluido

    const res = await consultar();

    expect(res.status).toBe(200);
    expect(res.body.map((p) => p.nombre)).toEqual(['Arroz', 'Café', 'Yerba']);
    // Cada producto se devuelve completo, sin el campo interno __v
    expect(res.body[1]).toEqual({
      _id: expect.any(String),
      nombre: 'Café',
      precio: 1000,
      stock: 3,
      stockMinimo: 3,
    });
  });

  it('responde 200 con un array vacío si ningún producto tiene stock bajo', async () => {
    await crear('Azúcar', 10, 3);

    const res = await consultar();

    expect(res.status).toBe(200);
    expect(res.body).toEqual([]);
  });

  it('refleja las ventas y reposiciones: el producto entra y sale de la lista', async () => {
    const yerba = await crear('Yerba', 6, 5);
    expect((await consultar()).body).toEqual([]);

    // Vender 1 deja stock 5 = mínimo -> pasa a stock bajo
    await request(app).post(`/api/productos/${yerba._id}/venta`).send({ cantidad: 1 });
    expect((await consultar()).body.map((p) => p.nombre)).toEqual(['Yerba']);

    // Reponer 1 deja stock 6 > mínimo -> sale de la lista
    await request(app).post(`/api/productos/${yerba._id}/reposicion`).send({ cantidad: 1 });
    expect((await consultar()).body).toEqual([]);
  });

  it('responde 500 con un mensaje genérico si falla la base de datos', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => {});
    jest
      .spyOn(productService, 'listarStockBajo')
      .mockRejectedValue(new Error('Fallo de conexión con MongoDB'));

    const res = await consultar();

    expect(res.status).toBe(500);
    expect(res.body).toEqual({ error: 'Error interno del servidor' });
  });
});
