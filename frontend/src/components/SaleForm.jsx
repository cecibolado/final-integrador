import { useState } from 'react';
import FormField from './FormField';
import { registrarVenta } from '../services/api';
import { validarCantidad } from '../validations/cantidad';

/**
 * HU03: formulario para registrar la venta de un producto.
 *
 * Se muestra dentro del listado, debajo de la fila del producto.
 *
 * Props:
 *   - producto: el producto a vender (se usa su _id, nombre y stock).
 *   - onVentaRegistrada(productoActualizado, cantidad): se llama tras una venta exitosa.
 *   - onCancelar(): se llama al presionar «Cancelar».
 */
function SaleForm({ producto, onVentaRegistrada, onCancelar }) {
  const [cantidad, setCantidad] = useState('');
  const [errorCampo, setErrorCampo] = useState(null);
  const [errorServidor, setErrorServidor] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const idCampo = `cantidad-venta-${producto._id}`;

  function handleChange(evento) {
    setCantidad(evento.target.value);
    setErrorCampo(null);
  }

  async function handleSubmit(evento) {
    evento.preventDefault();
    if (enviando) return; // evita envíos duplicados

    setErrorServidor(null);
    // Se valida contra el stock que se ve en pantalla; el backend vuelve a verificarlo
    const error = validarCantidad(cantidad, { maximo: producto.stock });
    setErrorCampo(error);
    if (error) return;

    setEnviando(true);
    try {
      const unidades = Number(cantidad);
      const actualizado = await registrarVenta(producto._id, unidades);
      onVentaRegistrada(actualizado, unidades);
    } catch (err) {
      // 400, 404, 409 (por ejemplo, si otra venta se registró antes) o sin conexión
      setErrorServidor(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      className="venta"
      onSubmit={handleSubmit}
      noValidate
      aria-label={`Registrar venta de ${producto.nombre}`}
    >
      <p className="venta__titulo">
        Registrar venta de <strong>{producto.nombre}</strong> · Stock disponible: {producto.stock}
      </p>

      {errorServidor && (
        <div className="alerta alerta--error venta__alerta" role="alert">
          <strong>No se pudo registrar la venta.</strong> {errorServidor}
        </div>
      )}

      <div className="venta__fila">
        <FormField
          id={idCampo}
          name="cantidad"
          label="Cantidad a vender"
          type="number"
          inputMode="numeric"
          min="1"
          max={producto.stock}
          step="1"
          value={cantidad}
          onChange={handleChange}
          error={errorCampo}
          placeholder="0"
          autoFocus
        />
        <div className="venta__acciones">
          <button type="submit" className="boton boton--primario" disabled={enviando}>
            {enviando ? 'Registrando…' : 'Confirmar venta'}
          </button>
          <button type="button" className="boton boton--secundario" onClick={onCancelar} disabled={enviando}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}

export default SaleForm;
