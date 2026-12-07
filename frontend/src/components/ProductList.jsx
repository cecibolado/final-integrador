import { Fragment, useState } from 'react';
import SaleForm from './SaleForm';
import { formatearPrecio } from '../utils/formato';
import './ProductList.css';

// Cantidad de columnas de la tabla (para que el formulario de venta ocupe toda la fila)
const COLUMNAS = 5;

/**
 * HU02: listado de productos.
 * HU03: acción «Vender» en cada fila.
 *
 * Los datos de productos llegan por props (desde App, que usa el hook
 * useProductos). El componente solo maneja estado de la interfaz:
 * qué formulario de venta está abierto y el mensaje de confirmación.
 *
 * Muestra uno de cuatro estados: cargando, error, vacío o la tabla.
 *
 * Props:
 *   - productos, cargando, error: estado del listado.
 *   - onVentaRegistrada (opcional): se llama tras una venta exitosa,
 *     para que App vuelva a pedir el listado actualizado.
 */
function ProductList({ productos, cargando, error, onVentaRegistrada }) {
  // _id del producto cuyo formulario de venta está abierto (solo uno a la vez)
  const [ventaAbiertaId, setVentaAbiertaId] = useState(null);
  const [mensajeVenta, setMensajeVenta] = useState(null);

  function alternarVenta(id) {
    setMensajeVenta(null);
    setVentaAbiertaId((actual) => (actual === id ? null : id));
  }

  function handleVentaRegistrada(producto, cantidad) {
    const unidades = cantidad === 1 ? 'unidad' : 'unidades';
    setMensajeVenta(
      `Venta registrada: ${cantidad} ${unidades} de «${producto.nombre}». Stock restante: ${producto.stock}.`
    );
    setVentaAbiertaId(null);
    onVentaRegistrada?.(producto);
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
              const ventaAbierta = ventaAbiertaId === producto._id;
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
                      <button
                        type="button"
                        className="boton boton--secundario boton--chico"
                        onClick={() => alternarVenta(producto._id)}
                        disabled={sinStock}
                        aria-expanded={ventaAbierta}
                        aria-label={`Vender ${producto.nombre}`}
                        title={sinStock ? 'Sin stock disponible' : undefined}
                      >
                        Vender
                      </button>
                    </td>
                  </tr>
                  {ventaAbierta && (
                    <tr className="listado__fila-venta">
                      <td colSpan={COLUMNAS}>
                        <SaleForm
                          producto={producto}
                          onVentaRegistrada={handleVentaRegistrada}
                          onCancelar={() => setVentaAbiertaId(null)}
                        />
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
      {mensajeVenta && (
        <div className="alerta alerta--exito" role="status">
          {mensajeVenta}
        </div>
      )}
      {contenido}
    </section>
  );
}

export default ProductList;
