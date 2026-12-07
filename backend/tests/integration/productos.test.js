const request = require('supertest');
const mongoose = require('mongoose');
const app = require('../../src/app');
const Product = require('../../src/models/Product');

/**
 * Pruebas de integración de HU01: Registrar un producto.
 *
 * Cada prueba envía una petición HTTP real a la app Express (con Supertest)
 * y verifica la respuesta y el estado de la base de datos.
 * La base es MongoDB en memoria (ver tests/setup.js) y se vacía entre pruebas.
 */

const productoValido = { nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3 };

// Envía un POST /api/productos con el body indicado
const registrar = (body) => request(app).post('/api/productos').send(body);

describe('POST /api/productos (HU01: Registrar un producto)', () => {
  describe('Casos exitosos', () => {
    it('registra un producto válido y responde 201 con el producto creado', async () => {
      const res = await registrar(productoValido);

      expect(res.status).toBe(201);
      expect(res.body).toMatchObject(productoValido);
      expect(res.body._id).toBeDefined();
    });

    it('guarda el producto en la base de datos', async () => {
      const res = await registrar(productoValido);

      const enBD = await Product.findById(res.body._id);
      expect(enBD).not.toBeNull();
      expect(enBD.nombre).toBe('Yerba');
      expect(enBD.precio).toBe(1500);
      expect(enBD.stock).toBe(10);
      expect(enBD.stockMinimo).toBe(3);
    });

    it('no incluye el campo __v en la respuesta, pero se conserva en la base de datos', async () => {
      const res = await registrar(productoValido);

      expect(res.body).not.toHaveProperty('__v');

      // Se consulta la colección directamente (sin pasar por toJSON)
      const documento = await mongoose.connection
        .collection('products')
        .findOne({ _id: new mongoose.Types.ObjectId(res.body._id) });
      expect(documento).toHaveProperty('__v', 0);
    });

    it('elimina los espacios al inicio y al final del nombre', async () => {
      const res = await registrar({ ...productoValido, nombre: '  Café  ' });

      expect(res.status).toBe(201);
      expect(res.body.nombre).toBe('Café');
    });

    it('acepta stock y stock mínimo iguales a cero', async () => {
      const res = await registrar({ ...productoValido, stock: 0, stockMinimo: 0 });

      expect(res.status).toBe(201);
      expect(res.body.stock).toBe(0);
      expect(res.body.stockMinimo).toBe(0);
    });

    it('acepta un precio con decimales', async () => {
      const res = await registrar({ ...productoValido, precio: 1500.5 });

      expect(res.status).toBe(201);
      expect(res.body.precio).toBe(1500.5);
    });

    it('permite registrar productos con el mismo nombre', async () => {
      await registrar(productoValido);
      const res = await registrar(productoValido);

      expect(res.status).toBe(201);
      expect(await Product.countDocuments({ nombre: 'Yerba' })).toBe(2);
    });

    it('ignora los campos que no pertenecen al producto', async () => {
      const idForzado = '000000000000000000000001';
      const res = await registrar({ ...productoValido, _id: idForzado, otroCampo: 'x' });

      expect(res.status).toBe(201);
      expect(res.body._id).not.toBe(idForzado);
      expect(res.body).not.toHaveProperty('otroCampo');
    });
  });

  describe('Errores de validación (400)', () => {
    const MSG_NOMBRE = 'El nombre es obligatorio y no puede estar vacío';
    const MSG_PRECIO = 'El precio debe ser un número mayor que cero';
    const MSG_STOCK = 'El stock debe ser un número entero mayor o igual a cero';
    const MSG_STOCK_MIN = 'El stock mínimo debe ser un número entero mayor o igual a cero';

    // [descripción, cambios sobre el producto válido, mensaje esperado]
    const casosInvalidos = [
      ['sin nombre', { nombre: undefined }, MSG_NOMBRE],
      ['nombre vacío', { nombre: '' }, MSG_NOMBRE],
      ['nombre con solo espacios', { nombre: '   ' }, MSG_NOMBRE],
      ['nombre numérico', { nombre: 123 }, MSG_NOMBRE],
      ['sin precio', { precio: undefined }, MSG_PRECIO],
      ['precio igual a cero', { precio: 0 }, MSG_PRECIO],
      ['precio negativo', { precio: -5 }, MSG_PRECIO],
      ['precio como texto', { precio: '10' }, MSG_PRECIO],
      ['precio booleano', { precio: true }, MSG_PRECIO],
      ['sin stock', { stock: undefined }, MSG_STOCK],
      ['stock negativo', { stock: -1 }, MSG_STOCK],
      ['stock con decimales', { stock: 2.5 }, MSG_STOCK],
      ['stock como texto', { stock: '10' }, MSG_STOCK],
      ['sin stock mínimo', { stockMinimo: undefined }, MSG_STOCK_MIN],
      ['stock mínimo negativo', { stockMinimo: -1 }, MSG_STOCK_MIN],
      ['stock mínimo con decimales', { stockMinimo: 1.5 }, MSG_STOCK_MIN],
    ];

    it.each(casosInvalidos)('responde 400 si se envía %s', async (_desc, cambios, mensaje) => {
      const res = await registrar({ ...productoValido, ...cambios });

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: mensaje });
      expect(await Product.countDocuments()).toBe(0);
    });

    it('informa todos los errores juntos cuando el body está vacío', async () => {
      const res = await registrar({});

      expect(res.status).toBe(400);
      expect(res.body.error).toBe(
        [MSG_NOMBRE, MSG_PRECIO, MSG_STOCK, MSG_STOCK_MIN].join('. ')
      );
    });

    it('rechaza un body que es un array', async () => {
      const res = await registrar([productoValido]);

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Debe enviar los datos del producto en formato JSON' });
    });

    it('rechaza una petición sin body', async () => {
      const res = await request(app).post('/api/productos');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'Debe enviar los datos del producto en formato JSON' });
    });

    it('rechaza un JSON mal formado', async () => {
      const res = await request(app)
        .post('/api/productos')
        .set('Content-Type', 'application/json')
        .send('{mal formado');

      expect(res.status).toBe(400);
      expect(res.body).toEqual({ error: 'El cuerpo de la petición no es un JSON válido' });
    });
  });

  describe('Validaciones del modelo (segunda barrera)', () => {
    it('el modelo rechaza datos inválidos aunque no pasen por la API', async () => {
      await expect(
        Product.create({ nombre: 'X', precio: 0, stock: -1, stockMinimo: 1.5 })
      ).rejects.toThrow(mongoose.Error.ValidationError);

      expect(await Product.countDocuments()).toBe(0);
    });
  });
});
