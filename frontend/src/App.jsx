import ProductForm from './components/ProductForm';
import ProductList from './components/ProductList';
import { useProductos } from './hooks/useProductos';

/**
 * Componente raíz de la aplicación.
 * Cada historia de usuario incorpora aquí su componente.
 *
 * App es dueño del listado de productos (useProductos) y lo comparte:
 * - ProductList lo muestra.
 * - ProductForm avisa cuando registra un producto, y ProductList cuando
 *   registra una venta o una reposición: en todos los casos App vuelve a
 *   pedir el listado al servidor para mostrarlo actualizado.
 */
function App() {
  const { productos, cargando, error, recargar } = useProductos();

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
        <ProductForm onProductoCreado={recargar} />

        {/* HU02: Consultar productos · HU03 y HU04: venta y reposición (desde el listado) */}
        <ProductList
          productos={productos}
          cargando={cargando}
          error={error}
          onVentaRegistrada={recargar}
          onReposicionRegistrada={recargar}
        />
      </main>
    </>
  );
}

export default App;
