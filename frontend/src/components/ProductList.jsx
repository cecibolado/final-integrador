import { formatearPrecio } from '../utils/formato';
import './ProductList.css';

/**
 * HU02: listado de productos.
 *
 * Es un componente de presentación: no pide los datos, los recibe por
 * props (desde App, que usa el hook useProductos). Así es simple de
 * probar: basta con pasarle distintos estados.
 *
 * Muestra uno de cuatro estados: cargando, error, vacío o la tabla.
 */
function ProductList({ productos, cargando, error }) {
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
            </tr>
          </thead>
          <tbody>
            {productos.map((producto) => (
              // key: identificador único que React usa para distinguir cada fila
              <tr key={producto._id}>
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
              </tr>
            ))}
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
      {contenido}
    </section>
  );
}

export default ProductList;
