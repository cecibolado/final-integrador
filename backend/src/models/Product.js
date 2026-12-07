const mongoose = require('mongoose');

/**
 * Esquema del producto.
 *
 * Define qué campos tiene un producto, de qué tipo son y qué reglas
 * deben cumplir. Mongoose verifica estas reglas antes de guardar en
 * MongoDB: es la última barrera para que no se guarden datos inválidos.
 */
const productSchema = new mongoose.Schema(
  {
    nombre: {
      type: String,
      required: [true, 'El nombre es obligatorio'],
      trim: true, // elimina espacios al inicio y al final ("  Yerba " -> "Yerba")
    },
    precio: {
      type: Number,
      required: [true, 'El precio es obligatorio'],
      // "min" de Mongoose acepta el valor límite (>=), pero el precio debe ser
      // estrictamente mayor que cero, por eso se usa un validador propio.
      validate: {
        validator: (valor) => valor > 0,
        message: 'El precio debe ser mayor que cero',
      },
    },
    stock: {
      type: Number,
      required: [true, 'El stock es obligatorio'],
      min: [0, 'El stock no puede ser negativo'],
      validate: {
        validator: Number.isInteger,
        message: 'El stock debe ser un número entero',
      },
    },
    stockMinimo: {
      type: Number,
      required: [true, 'El stock mínimo es obligatorio'],
      min: [0, 'El stock mínimo no puede ser negativo'],
      validate: {
        validator: Number.isInteger,
        message: 'El stock mínimo debe ser un número entero',
      },
    },
  },
  {
    // Al convertir el documento a JSON (respuestas de la API) se omite "__v".
    // El campo se sigue guardando en MongoDB y Mongoose lo sigue usando
    // internamente para el control de versiones del documento.
    toJSON: { versionKey: false },
  }
);

// El modelo "Product" se guarda en la colección "products" de MongoDB
module.exports = mongoose.model('Product', productSchema);
