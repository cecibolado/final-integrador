import ProductForm from './components/ProductForm';
import ProductList from './components/ProductList';
import LowStockList from './components/LowStockList';
import { useProductos } from './hooks/useProductos';
import { useStockBajo } from './hooks/useStockBajo';

/**
 * Componente raíz de la aplicación.
 * Cada historia de usuario incorpora aquí su componente.
 *
 * App es dueño del listado de productos (useProductos) y lo comparte:
 * - ProductList lo muestra.
 * - ProductForm avisa cuando registra un producto, y ProductList cuando
 *   registra una venta o una reposición: en todos los casos App vuelve a
 *   pedir el listado al servidor para mostrarlo actualizado.
 *
 * HU05: App también obtiene los productos con stock bajo (useStockBajo).
 * Como registrar, vender o reponer cambian el stock, después de cada una
 * de esas operaciones se vuelven a pedir ambas listas (actualizarDatos).
 */
function App() {
  const { productos, cargando, error, recargar } = useProductos();
  const stockBajo = useStockBajo();

  function actualizarDatos() {
    recargar();
    stockBajo.recargar();
  }

  return (
    <>
      <header className="app-encabezado">
        <div className="container app-encabezado__contenido">
          <h1>Control de Stock</h1>
          <p className="app-encabezado__subtitulo">Gestión de productos e inventario</p>
        </div>
      </header>

      <main className="container app-contenido">
        {/* HU01: Registrar un producto */}
        <ProductForm onProductoCreado={actualizarDatos} />

        {/* HU02: Consultar productos · HU03 y HU04: venta y reposición (desde el listado) */}
        <ProductList
          productos={productos}
          cargando={cargando}
          error={error}
          onVentaRegistrada={actualizarDatos}
          onReposicionRegistrada={actualizarDatos}
        />

        {/* HU05: Consultar productos con stock bajo */}
        <LowStockList
          productos={stockBajo.productos}
          cargando={stockBajo.cargando}
          error={stockBajo.error}
        />
      </main>
    </>
  );
}

export default App;
