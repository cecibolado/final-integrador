import ProductForm from './components/ProductForm';

/**
 * Componente raíz de la aplicación.
 * Cada historia de usuario incorpora aquí su componente.
 */
function App() {
  return (
    <>
      <header className="app-encabezado">
        <div className="container app-encabezado__contenido">
          <h1>Control de Stock</h1>
          <p className="app-encabezado__subtitulo">Gestión de productos e inventario</p>
        </div>
      </header>

      <main className="container">
        {/* HU01: Registrar un producto */}
        <ProductForm />
      </main>
    </>
  );
}

export default App;
