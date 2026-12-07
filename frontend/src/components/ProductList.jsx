import { Fragment, useState } from 'react';
import SaleForm from './SaleForm';
import RestockForm from './RestockForm';
import { formatearPrecio } from '../utils/formato';
import './ProductList.css';

// Cantidad de columnas de la tabla (para que los formularios ocupen toda la fila)
const COLUMNAS = 5;

// "1 unidad" / "3 unidades"
const unidades = (n) => `${n} ${n === 1 ? 'unidad' : 'unidades'}`;

/**
 * HU02: listado de productos.
 * HU03: acción «Vender» en cada fila.
 * HU04: acción «Reponer stock» en cada fila.
 *
 * Los datos de productos llegan por props (desde App, que usa el hook
 * useProductos). El componente solo maneja estado de la interfaz:
 * qué formulario está abierto y el mensaje de confirmación.
 *
 * Muestra uno de cuatro estados: cargando, error, vacío o la tabla.
 *
 * Props:
 *   - productos, cargando, error: estado del listado.
 *   - onVentaRegistrada (opcional): se llama tras una venta exitosa.
 *   - onReposicionRegistrada (opcional): se llama tras una reposición exitosa.
 *   En ambos casos App vuelve a pedir el listado actualizado.
 */
function ProductList({ productos, cargando, error, onVentaRegistrada, onReposicionRegistrada }) {
  // Formulario abierto: { id, tipo: 'venta' | 'reposicion' } o null (solo uno a la vez)
  const [operacionAbierta, setOperacionAbierta] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  const estaAbierta = (id, tipo) => operacionAbierta?.id === id && operacionAbierta?.tipo === tipo;

  // Abre el formulario indicado; si ya estaba abierto, lo cierra
  function alternarOperacion(id, tipo) {
    setMensaje(null);
    setOperacionAbierta((actual) => (actual?.id === id && actual?.tipo === tipo ? null : { id, tipo }));
  }

  function handleVentaRegistrada(producto, cantidad) {
    setMensaje(
      `Venta registrada: ${unidades(cantidad)} de «${producto.nombre}». Stock restante: ${producto.stock}.`
    );
    setOperacionAbierta(null);
    onVentaRegistrada?.(producto);
  }

  function handleReposicionRegistrada(producto, cantidad) {
    setMensaje(
      `Reposición registrada: ${unidades(cantidad)} de «${producto.nombre}». Stock actual: ${producto.stock}.`
    );
    setOperacionAbierta(null);
    onReposicionRegistrada?.(producto);
  }

  let contenido;

  if (cargando) {
    contenido = (
      <p className="listado__estado" role="status">
        Cargando productos…
      </p>
    );
  } else if (error) {
    contenido = (
      <div className="alerta alerta--error" role="alert">
        <strong>No se pudieron cargar los productos.</strong>
        <p className="listado__detalle-error">{error}</p>
      </div>
    );
  } else if (productos.length === 0) {
    contenido = (
      <p className="listado__estado">
        Todavía no hay productos registrados. Use el formulario para agregar el primero.
      </p>
    );
  } else {
    contenido = (
      <div className="listado__contenedor-tabla">
        <table className="listado__tabla">
          <thead>
            <tr>
              <th scope="col">Nombre</th>
              <th scope="col" className="listado__numero">Precio</th>
              <th scope="col" className="listado__numero">Stock</th>
              <th scope="col" className="listado__numero">Stock mínimo</th>
              <th scope="col" className="listado__acciones">Acciones</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((producto) => {
              const ventaAbierta = estaAbierta(producto._id, 'venta');
              const reposicionAbierta = estaAbierta(producto._id, 'reposicion');
              const sinStock = producto.stock === 0;
              return (
                // Fragment agrupa la fila del producto y la fila del formulario sin agregar HTML extra
                <Fragment key={producto._id}>
                  <tr>
                    <td data-label="Nombre">{producto.nombre}</td>
                    <td data-label="Precio" className="listado__numero">
                      {formatearPrecio(producto.precio)}
                    </td>
                    <td data-label="Stock" className="listado__numero">
                      {producto.stock}
                    </td>
                    <td data-label="Stock mínimo" className="listado__numero">
                      {producto.stockMinimo}
                    </td>
                    <td data-label="Acciones" className="listado__acciones">
                      <div className="listado__botones">
                        <button
                          type="button"
                          className="boton boton--secundario boton--chico"
                          onClick={() => alternarOperacion(producto._id, 'venta')}
                          disabled={sinStock}
                          aria-expanded={ventaAbierta}
                          aria-label={`Vender ${producto.nombre}`}
                          title={sinStock ? 'Sin stock disponible' : undefined}
                        >
                          Vender
                        </button>
                        {/* Reponer siempre está disponible, incluso sin stock */}
                        <button
                          type="button"
                          className="boton boton--secundario boton--chico"
                          onClick={() => alternarOperacion(producto._id, 'reposicion')}
                          aria-expanded={reposicionAbierta}
                          aria-label={`Reponer stock de ${producto.nombre}`}
                        >
                          Reponer stock
                        </button>
                      </div>
                    </td>
                  </tr>
                  {(ventaAbierta || reposicionAbierta) && (
                    <tr className="listado__fila-operacion">
                      <td colSpan={COLUMNAS}>
                        {ventaAbierta ? (
                          <SaleForm
                            producto={producto}
                            onVentaRegistrada={handleVentaRegistrada}
                            onCancelar={() => setOperacionAbierta(null)}
                          />
                        ) : (
                          <RestockForm
                            producto={producto}
                            onReposicionRegistrada={handleReposicionRegistrada}
                            onCancelar={() => setOperacionAbierta(null)}
                          />
                        )}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section className="tarjeta" aria-labelledby="titulo-listado">
      <header className="tarjeta__encabezado listado__encabezado">
        <h2 id="titulo-listado">Listado de productos</h2>
        {!cargando && !error && productos.length > 0 && (
          <span className="listado__contador">
            {productos.length} {productos.length === 1 ? 'producto' : 'productos'}
          </span>
        )}
      </header>
      {mensaje && (
        <div className="alerta alerta--exito" role="status">
          {mensaje}
        </div>
      )}
      {contenido}
    </section>
  );
}

export default ProductList;
