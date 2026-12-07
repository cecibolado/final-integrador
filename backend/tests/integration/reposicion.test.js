const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const Product = require('../../src/models/Product');

/**
 * Pruebas de integración de HU04: Reponer stock.
 *
 * POST /api/productos/:id/reposicion  con body { "cantidad": n }
 *
 * Cada prueba crea sus propios productos en la base en memoria
 * (que se vacía entre pruebas, ver tests/setup.js).
 */

const crearProducto = (datos = {}) =>
  Product.create({ nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3, ...datos });

const reponer = (id, body) => request(app).post(`/api/productos/${id}/reposicion`).send(body);

const stockEnBD = async (id) => (await Product.findById(id)).stock;

describe('POST /api/productos/:id/reposicion (HU04: Reponer stock)', () => {
  describe('Reposiciones válidas (200)', () => {
    it('suma la cantidad al stock actual y responde 200 con el producto actualizado', async () => {
      const producto = await crearProducto({ stock: 10 });

      const res = await reponer(producto._id, { cantidad: 5 });

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        _id: producto._id.toString(),
        nombre: 'Yerba',
        precio: 1500,
        stock: 15,
        stockMinimo: 3,
      });
    });

    it('actualiza el stock en la base de datos (incrementa, no reemplaza)', async () => {
      const producto = await crearProducto({ stock: 10 });

      await reponer(producto._id, { cantidad: 5 });

      // Si reemplazara, el stock sería 5; al incrementar es 10 + 5
      expect(await stockEnBD(producto._id)).toBe(15);
    });

    it('repone un producto sin stock', async () => {
      const producto = await crearProducto({ stock: 0 });

      const res = await reponer(producto._id, { cantidad: 4 });

      expect(res.status).toBe(200);
      expect(res.body.stock).toBe(4);
    });

    it('acumula correctamente varias reposiciones sucesivas', async () => {
      const producto = await crearProducto({ stock: 10 });

      await reponer(producto._id, { cantidad: 5 });
      const res = await reponer(producto._id, { cantidad: 7 });

      expect(res.body.stock).toBe(22);
      expect(await stockEnBD(producto._id)).toBe(22);
    });

    it('solo modifica el stock del producto repuesto', async () => {
      const repuesto = await crearProducto({ nombre: 'Yerba', stock: 10 });
      const otro = await crearProducto({ nombre: 'Café', stock: 8 });

      await reponer(repuesto._id, { cantidad: 2 });

      expect(await stockEnBD(repuesto._id)).toBe(12);
      expect(await stockEnBD(otro._id)).toBe(8);
    });

    it('ignora otros campos del body (no permite reemplazar el stock ni el precio)', async () => {
      const producto = await crearProducto({ stock: 10, precio: 1500 });

      const res = await reponer(producto._id, { cantidad: 1, stock: 999, precio: 1 });

      expect(res.status).toBe(200);
      expect(res.body.stock).toBe(11);
      expect(res.body.precio).toBe(1500);
    });

    it('funciona junto con las ventas: vender y reponer dejan el stock correcto', async () => {
      const producto = await crearProducto({ stock: 10 });

      await request(app).post(`/api/productos/${producto._id}/venta`).send({ cantidad: 8 });
      await reponer(producto._id, { cantidad: 5 });

      expect(await stockEnBD(producto._id)).toBe(7);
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

      const res = await reponer(producto._id, body);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: MSG_CANTIDAD });
      expect(await stockEnBD(producto._id)).toBe(10);
    });

    it('responde 400 si la petición no tiene body', async () => {
      const producto = await crearProducto();

      const res = await request(app).post(`/api/productos/${producto._id}/reposicion`);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Debe enviar la cantidad en formato JSON' });
    });

    it('responde 400 si el id del producto no tiene un formato válido', async () => {
      const res = await reponer('abc123', { cantidad: 1 });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'El id del producto no es válido' });
    });
  });

  describe('Producto inexistente (404)', () => {
    it('responde 404 si no existe un producto con ese id', async () => {
      const idInexistente = new mongoose.Types.ObjectId();

      const res = await reponer(idInexistente, { cantidad: 1 });

      expect(res.status).toBe(404);
      expect(res.body).toEqual({ error: 'El producto no existe' });
    });

    it('no crea un producto nuevo al reponer un id inexistente', async () => {
      await reponer(new mongoose.Types.ObjectId(), { cantidad: 5 });

      expect(await Product.countDocuments()).toBe(0);
    });
  });

  describe('Reposiciones simultáneas', () => {
    it('suma todas las reposiciones aunque lleguen al mismo tiempo', async () => {
      const producto = await crearProducto({ stock: 0 });

      // 10 reposiciones de 3 unidades enviadas en paralelo
      const respuestas = await Promise.all(
        Array.from({ length: 10 }, () => reponer(producto._id, { cantidad: 3 }))
      );

      expect(respuestas.every((r) => r.status === 200)).toBe(true);
      expect(await stockEnBD(producto._id)).toBe(30);
    });
  });
});
