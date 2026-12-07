import { formatearPrecio } from '../utils/formato';
import './ProductList.css'; // reutiliza los estilos de tabla del listado general (HU02)
import './LowStockList.css';

/**
 * HU05: productos con stock bajo (stock <= stockMinimo).
 *
 * Componente de presentación: recibe los datos por props (desde App, que
 * usa el hook useStockBajo). El filtrado ya lo hizo el backend.
 *
 * Muestra uno de cuatro estados: cargando, error, sin alertas o la tabla.
 *
 * Props: productos, cargando, error.
 */
function LowStockList({ productos, cargando, error }) {
  let contenido;

  if (cargando) {
    contenido = (
      <p className="listado__estado" role="status">
        Cargando productos con stock bajo…
      </p>
    );
  } else if (error) {
    contenido = (
      <div className="alerta alerta--error" role="alert">
        <strong>No se pudieron cargar los productos con stock bajo.</strong>
        <p className="listado__detalle-error">{error}</p>
      </div>
    );
  } else if (productos.length === 0) {
    contenido = (
      <p className="listado__estado">
        No hay alertas: todos los productos tienen stock por encima del mínimo.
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
              <th scope="col" className="listado__numero">Stock actual</th>
              <th scope="col" className="listado__numero">Stock mínimo</th>
            </tr>
          </thead>
          <tbody>
            {productos.map((producto) => (
              <tr key={producto._id}>
                <td data-label="Nombre">{producto.nombre}</td>
                <td data-label="Precio" className="listado__numero">
                  {formatearPrecio(producto.precio)}
                </td>
                <td data-label="Stock actual" className="listado__numero stock-bajo__stock">
                  {producto.stock}
                </td>
                <td data-label="Stock mínimo" className="listado__numero">
                  {producto.stockMinimo}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    );
  }

  return (
    <section className="tarjeta stock-bajo" aria-labelledby="titulo-stock-bajo">
      <header className="tarjeta__encabezado listado__encabezado">
        <h2 id="titulo-stock-bajo">Productos con stock bajo</h2>
        {!cargando && !error && productos.length > 0 && (
          <span className="listado__contador">
            {productos.length} {productos.length === 1 ? 'alerta' : 'alertas'}
          </span>
        )}
      </header>
      {contenido}
    </section>
  );
}

export default LowStockList;
