import { useState } from 'react';
import FormField from './FormField';
import { crearProducto } from '../services/api';
import { validarProducto, aProductoApi } from '../validations/producto';
import './ProductForm.css';

// Estado inicial del formulario: los inputs siempre manejan texto
const VALORES_INICIALES = { nombre: '', precio: '', stock: '', stockMinimo: '' };

/**
 * HU01: formulario para registrar un producto.
 *
 * Flujo:
 *   1. El usuario completa los campos (estado "valores").
 *   2. Al enviar, se valida en el navegador (validarProducto).
 *   3. Si es válido, se llama a la API (crearProducto).
 *   4. Según el resultado se muestra un mensaje de éxito o de error.
 *
 * Props:
 *   - onProductoCreado (opcional): función que se llama con el producto
 *     creado, para que otros componentes se actualicen (por ejemplo, el listado).
 */
function ProductForm({ onProductoCreado }) {
  const [valores, setValores] = useState(VALORES_INICIALES);
  const [errores, setErrores] = useState({});
  const [enviando, setEnviando] = useState(false);
  // { tipo: 'exito' | 'error', texto: string } o null
  const [mensaje, setMensaje] = useState(null);

  // Actualiza el campo que cambió y borra su error (el usuario lo está corrigiendo)
  function handleChange(evento) {
    const { name, value } = evento.target;
    setValores((anteriores) => ({ ...anteriores, [name]: value }));
    if (errores[name]) {
      setErrores((anteriores) => ({ ...anteriores, [name]: undefined }));
    }
  }

  async function handleSubmit(evento) {
    evento.preventDefault(); // evita que el navegador recargue la página

    // Protección contra envíos duplicados (doble clic, Enter repetido)
    if (enviando) return;

    setMensaje(null);
    const erroresValidacion = validarProducto(valores);
    setErrores(erroresValidacion);
    if (Object.keys(erroresValidacion).length > 0) {
      return; // hay errores: no se envía nada al servidor
    }

    setEnviando(true);
    try {
      const producto = await crearProducto(aProductoApi(valores));
      setMensaje({ tipo: 'exito', texto: `Producto «${producto.nombre}» registrado correctamente.` });
      setValores(VALORES_INICIALES);
      // "?." llama a la función solo si fue recibida por props
      onProductoCreado?.(producto);
    } catch (error) {
      // ApiError: mensajes del backend (400) o de falta de conexión
      setMensaje({ tipo: 'error', texto: error.message });
    } finally {
      // finally se ejecuta siempre: con éxito o con error, se reactiva el botón
      setEnviando(false);
    }
  }

  // El backend une varios errores con ". ": se muestran como lista
  const mensajesError = mensaje?.tipo === 'error' ? mensaje.texto.split('. ') : [];

  return (
    <section className="tarjeta" aria-labelledby="titulo-registro">
      <header className="tarjeta__encabezado">
        <h2 id="titulo-registro">Registrar producto</h2>
        <p className="tarjeta__descripcion">Complete los datos para dar de alta un producto en el inventario.</p>
      </header>

      {mensaje?.tipo === 'exito' && (
        <div className="alerta alerta--exito" role="status">
          {mensaje.texto}
        </div>
      )}

      {mensaje?.tipo === 'error' && (
        <div className="alerta alerta--error" role="alert">
          <strong>No se pudo registrar el producto.</strong>
          <ul>
            {mensajesError.map((texto) => (
              <li key={texto}>{texto}</li>
            ))}
          </ul>
        </div>
      )}

      {/* noValidate: se usa la validación propia en lugar de los globos del navegador,
          para mostrar mensajes claros y uniformes */}
      <form className="formulario-producto" onSubmit={handleSubmit} noValidate>
        <FormField
          id="nombre"
          name="nombre"
          label="Nombre"
          type="text"
          value={valores.nombre}
          onChange={handleChange}
          error={errores.nombre}
          placeholder="Ej.: Yerba mate 1 kg"
          autoComplete="off"
        />
        <FormField
          id="precio"
          name="precio"
          label="Precio ($)"
          type="number"
          inputMode="decimal"
          min="0"
          step="0.01"
          value={valores.precio}
          onChange={handleChange}
          error={errores.precio}
          placeholder="0,00"
        />
        <FormField
          id="stock"
          name="stock"
          label="Stock actual"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          value={valores.stock}
          onChange={handleChange}
          error={errores.stock}
          hint="Unidades disponibles"
          placeholder="0"
        />
        <FormField
          id="stockMinimo"
          name="stockMinimo"
          label="Stock mínimo"
          type="number"
          inputMode="numeric"
          min="0"
          step="1"
          value={valores.stockMinimo}
          onChange={handleChange}
          error={errores.stockMinimo}
          hint="Por debajo de este valor, el stock se considera bajo"
          placeholder="0"
        />

        <div className="formulario-producto__acciones">
          <button type="submit" className="boton boton--primario" disabled={enviando}>
            {enviando ? 'Registrando…' : 'Registrar producto'}
          </button>
        </div>
      </form>
    </section>
  );
}

export default ProductForm;
