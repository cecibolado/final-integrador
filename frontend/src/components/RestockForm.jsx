import { useState } from 'react';
import FormField from './FormField';
import { reponerStock } from '../services/api';
import { validarCantidad } from '../validations/cantidad';

/**
 * HU04: formulario para reponer stock de un producto.
 *
 * Sigue el mismo patrón que SaleForm (HU03) y se muestra dentro del
 * listado, debajo de la fila del producto. A diferencia de la venta,
 * no tiene máximo: siempre se puede reponer.
 *
 * Props:
 *   - producto: el producto a reponer (se usa su _id, nombre y stock).
 *   - onReposicionRegistrada(productoActualizado, cantidad): se llama tras una reposición exitosa.
 *   - onCancelar(): se llama al presionar «Cancelar».
 */
function RestockForm({ producto, onReposicionRegistrada, onCancelar }) {
  const [cantidad, setCantidad] = useState('');
  const [errorCampo, setErrorCampo] = useState(null);
  const [errorServidor, setErrorServidor] = useState(null);
  const [enviando, setEnviando] = useState(false);

  const idCampo = `cantidad-reposicion-${producto._id}`;

  function handleChange(evento) {
    setCantidad(evento.target.value);
    setErrorCampo(null);
  }

  async function handleSubmit(evento) {
    evento.preventDefault();
    if (enviando) return; // evita envíos duplicados

    setErrorServidor(null);
    const error = validarCantidad(cantidad);
    setErrorCampo(error);
    if (error) return;

    setEnviando(true);
    try {
      const unidades = Number(cantidad);
      const actualizado = await reponerStock(producto._id, unidades);
      onReposicionRegistrada(actualizado, unidades);
    } catch (err) {
      // 400, 404 (por ejemplo, si el producto fue eliminado) o sin conexión
      setErrorServidor(err.message);
    } finally {
      setEnviando(false);
    }
  }

  return (
    <form
      className="operacion"
      onSubmit={handleSubmit}
      noValidate
      aria-label={`Reponer stock de ${producto.nombre}`}
    >
      <p className="operacion__titulo">
        Reponer stock de <strong>{producto.nombre}</strong> · Stock actual: {producto.stock}
      </p>

      {errorServidor && (
        <div className="alerta alerta--error operacion__alerta" role="alert">
          <strong>No se pudo reponer el stock.</strong> {errorServidor}
        </div>
      )}

      <div className="operacion__fila">
        <FormField
          id={idCampo}
          name="cantidad"
          label="Cantidad a reponer"
          type="number"
          inputMode="numeric"
          min="1"
          step="1"
          value={cantidad}
          onChange={handleChange}
          error={errorCampo}
          placeholder="0"
          autoFocus
        />
        <div className="operacion__acciones">
          <button type="submit" className="boton boton--primario" disabled={enviando}>
            {enviando ? 'Registrando…' : 'Confirmar reposición'}
          </button>
          <button type="button" className="boton boton--secundario" onClick={onCancelar} disabled={enviando}>
            Cancelar
          </button>
        </div>
      </div>
    </form>
  );
}

export default RestockForm;
