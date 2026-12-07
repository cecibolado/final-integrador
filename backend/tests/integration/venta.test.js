const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const Product = require('../../src/models/Product');

/**
 * Pruebas de integración de HU03: Registrar una venta.
 *
 * POST /api/productos/:id/venta  con body { "cantidad": n }
 *
 * Cada prueba crea sus propios productos en la base en memoria
 * (que se vacía entre pruebas, ver tests/setup.js).
 */

// Crea un producto directamente en la base y lo devuelve
const crearProducto = (datos = {}) =>
  Product.create({ nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3, ...datos });

// Envía la venta. Si body se pasa explícitamente, se usa tal cual.
const vender = (id, body) => request(app).post(`/api/productos/${id}/venta`).send(body);

// Lee el stock actual directamente de la base de datos
const stockEnBD = async (id) => (await Product.findById(id)).stock;

describe('POST /api/productos/:id/venta (HU03: Registrar una venta)', () => {
  describe('Ventas válidas (200)', () => {
    it('descuenta la cantidad vendida y responde 200 con el producto actualizado', async () => {
      const producto = await crearProducto({ stock: 10 });

      const res = await vender(producto._id, { cantidad: 3 });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        _id: producto._id.toString(),
        nombre: 'Yerba',
        precio: 1500,
        stock: 7,
        stockMinimo: 3,
      });
    });

    it('actualiza el stock en la base de datos', async () => {
      const producto = await crearProducto({ stock: 10 });

      await vender(producto._id, { cantidad: 3 });

      expect(await stockEnBD(producto._id)).toBe(7);
    });

    it('permite vender exactamente todo el stock disponible (queda en 0)', async () => {
      const producto = await crearProducto({ stock: 5 });

      const res = await vender(producto._id, { cantidad: 5 });

      expect(res.status).toBe(200);
      expect(res.body.stock).toBe(0);
      expect(await stockEnBD(producto._id)).toBe(0);
    });

    it('acumula correctamente varias ventas sucesivas', async () => {
      const producto = await crearProducto({ stock: 10 });

      await vender(producto._id, { cantidad: 3 });
      const res = await vender(producto._id, { cantidad: 4 });

      expect(res.body.stock).toBe(3);
      expect(await stockEnBD(producto._id)).toBe(3);
    });

    it('solo modifica el stock del producto vendido', async () => {
      const vendido = await crearProducto({ nombre: 'Yerba', stock: 10 });
      const otro = await crearProducto({ nombre: 'Café', stock: 8 });

      await vender(vendido._id, { cantidad: 2 });

      expect(await stockEnBD(vendido._id)).toBe(8);
      expect(await stockEnBD(otro._id)).toBe(8);
    });

    it('ignora otros campos del body (solo se usa la cantidad)', async () => {
      const producto = await crearProducto({ stock: 10, precio: 1500 });

      const res = await vender(producto._id, { cantidad: 1, stock: 999, precio: 1 });

      expect(res.status).toBe(200);
      expect(res.body.stock).toBe(9);
      expect(res.body.precio).toBe(1500);
    });
  });

  describe('Stock insuficiente (409)', () => {
    it('rechaza vender más unidades que las disponibles y no modifica el stock', async () => {
      const producto = await crearProducto({ stock: 5 });

      const res = await vender(producto._id, { cantidad: 6 });

      expect(res.status).toBe(409);
      expect(res.body).toEqual({ error: 'Stock insuficiente: se intentó vender 6 y hay 5 disponibles' });
      expect(await stockEnBD(producto._id)).toBe(5);
    });

    it('rechaza vender un producto sin stock', async () => {
      const producto = await crearProducto({ stock: 0 });

      const res = await vender(producto._id, { cantidad: 1 });

      expect(res.status).toBe(409);
      expect(await stockEnBD(producto._id)).toBe(0);
    });
  });

  describe('Datos inválidos (400)', () => {
    const MSG_CANTIDAD = 'La cantidad debe ser un número entero mayor que cero';

    it.each([
      ['cantidad igual a cero', { cantidad: 0 }],
      ['cantidad negativa', { cantidad: -2 }],
      ['cantidad con decimales', { cantidad: 2.5 }],
      ['cantidad como texto', { cantidad: '3' }],
      ['cantidad booleana', { cantidad: true }],
      ['cantidad nula', { cantidad: null }],
      ['body sin cantidad', {}],
    ])('responde 400 si se envía %s y no modifica el stock', async (_desc, body) => {
      const producto = await crearProducto({ stock: 10 });

      const res = await vender(producto._id, body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: MSG_CANTIDAD });
      expect(await stockEnBD(producto._id)).toBe(10);
    });

    it('responde 400 si la petición no tiene body', async () => {
      const producto = await crearProducto();

      const res = await request(app).post(`/api/productos/${producto._id}/venta`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Debe enviar la cantidad en formato JSON' });
    });

    it('responde 400 si el id del producto no tiene un formato válido', async () => {
      const res = await vender('abc123', { cantidad: 1 });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'El id del producto no es válido' });
    });
  });

  describe('Producto inexistente (404)', () => {
    it('responde 404 si no existe un producto con ese id', async () => {
      const idInexistente = new mongoose.Types.ObjectId();

      const res = await vender(idInexistente, { cantidad: 1 });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'El producto no existe' });
    });
  });

  describe('Ventas simultáneas', () => {
    it('nunca vende más que el stock aunque lleguen muchas ventas al mismo tiempo', async () => {
      const producto = await crearProducto({ stock: 5 });

      // 10 ventas de 1 unidad enviadas en paralelo sobre un stock de 5
      const respuestas = await Promise.all(
        Array.from({ length: 10 }, () => vender(producto._id, { cantidad: 1 }))
      );
      const estados = respuestas.map((r) => r.status);

      expect(estados.filter((s) => s === 200)).toHaveLength(5);
      expect(estados.filter((s) => s === 409)).toHaveLength(5);
      expect(await stockEnBD(producto._id)).toBe(0);
    });

    it('de dos ventas simultáneas que no entran juntas, solo una se registra', async () => {
      const producto = await crearProducto({ stock: 5 });

      const [a, b] = await Promise.all([
        vender(producto._id, { cantidad: 3 }),
        vender(producto._id, { cantidad: 3 }),
      ]);

      expect([a.status, b.status].sort()).toEqual([200, 409]);
      expect(await stockEnBD(producto._id)).toBe(2);
    });
  });
});
