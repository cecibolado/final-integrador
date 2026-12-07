import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import App from './App';
import {
  obtenerProductos,
  crearProducto,
  registrarVenta,
  reponerStock,
  obtenerProductosStockBajo,
  ApiError,
  MENSAJE_SIN_CONEXION,
} from './services/api';

/**
 * Pruebas de App: verifican que los componentes funcionen juntos
 * (formulario de HU01 + listado de HU02 + ventas de HU03 + reposición de HU04
 * + stock bajo de HU05)
 * con la API simulada.
 */
vi.mock('./services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  obtenerProductos: vi.fn(),
  crearProducto: vi.fn(),
  registrarVenta: vi.fn(),
  reponerStock: vi.fn(),
  obtenerProductosStockBajo: vi.fn(),
}));

const yerba = { _id: '1', nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3 };
const cafe = { _id: '2', nombre: 'Café', precio: 4200, stock: 5, stockMinimo: 2 };

beforeEach(() => {
  obtenerProductos.mockReset();
  crearProducto.mockReset();
  registrarVenta.mockReset();
  reponerStock.mockReset();
  // HU05: por defecto no hay productos con stock bajo
  obtenerProductosStockBajo.mockReset().mockResolvedValue([]);
});

describe('App', () => {
  it('muestra el título de la aplicación', async () => {
    obtenerProductos.mockResolvedValue([]);
    render(<App />);

    expect(screen.getByRole('heading', { name: 'Control de Stock' })).toBeInTheDocument();
    // Se espera a que termine la carga para no dejar actualizaciones pendientes
    expect(await screen.findByText(/Todavía no hay productos/)).toBeInTheDocument();
  });

  it('al iniciar, muestra el estado de carga y luego los productos obtenidos de la API', async () => {
    obtenerProductos.mockResolvedValue([yerba]);
    render(<App />);

    expect(screen.getByText('Cargando productos…')).toBeInTheDocument();
    expect(await screen.findByRole('cell', { name: 'Yerba' })).toBeInTheDocument();
    expect(screen.queryByText('Cargando productos…')).not.toBeInTheDocument();
    expect(obtenerProductos).toHaveBeenCalledTimes(1);
  });

  it('muestra un mensaje de error si no se puede obtener el listado', async () => {
    obtenerProductos.mockRejectedValue(new ApiError(MENSAJE_SIN_CONEXION, 0));
    render(<App />);

    const alerta = await screen.findByRole('alert');
    expect(alerta).toHaveTextContent('No se pudieron cargar los productos.');
    expect(alerta).toHaveTextContent('No se pudo conectar con el servidor');
    // El formulario sigue disponible aunque el listado haya fallado
    expect(screen.getByRole('button', { name: 'Registrar producto' })).toBeEnabled();
  });

  it('actualiza el listado después de registrar un producto, sin duplicarlo', async () => {
    // 1ª carga: solo Yerba. Después de registrar, el servidor devuelve Café y Yerba.
    obtenerProductos.mockResolvedValueOnce([yerba]).mockResolvedValueOnce([cafe, yerba]);
    crearProducto.mockResolvedValue(cafe);
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('cell', { name: 'Yerba' });

    await user.type(screen.getByLabelText('Nombre'), 'Café');
    await user.type(screen.getByLabelText('Precio ($)'), '4200');
    await user.type(screen.getByLabelText('Stock actual'), '5');
    await user.type(screen.getByLabelText('Stock mínimo'), '2');
    await user.click(screen.getByRole('button', { name: 'Registrar producto' }));

    const tabla = screen.getByRole('table');
    expect(await within(tabla).findByRole('cell', { name: 'Café' })).toBeInTheDocument();

    // Cada producto aparece una sola vez
    expect(within(tabla).getAllByRole('cell', { name: 'Café' })).toHaveLength(1);
    expect(within(tabla).getAllByRole('cell', { name: 'Yerba' })).toHaveLength(1);
    expect(within(tabla).getAllByRole('row')).toHaveLength(3); // encabezado + 2 productos
    expect(obtenerProductos).toHaveBeenCalledTimes(2);
  });

  it('no vuelve a pedir el listado si el registro falla', async () => {
    obtenerProductos.mockResolvedValue([yerba]);
    crearProducto.mockRejectedValue(new ApiError('El precio debe ser un número mayor que cero', 400));
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('cell', { name: 'Yerba' });

    await user.type(screen.getByLabelText('Nombre'), 'Café');
    await user.type(screen.getByLabelText('Precio ($)'), '4200');
    await user.type(screen.getByLabelText('Stock actual'), '5');
    await user.type(screen.getByLabelText('Stock mínimo'), '2');
    await user.click(screen.getByRole('button', { name: 'Registrar producto' }));

    expect(await screen.findByText('El precio debe ser un número mayor que cero')).toBeInTheDocument();
    expect(obtenerProductos).toHaveBeenCalledTimes(1);
  });

  // Celda de stock de la fila de un producto (3ª columna)
  const celdaStock = (nombre) =>
    within(screen.getByRole('cell', { name: nombre }).closest('tr')).getAllByRole('cell')[2];

  async function venderDesdeElListado(user, nombre, cantidad) {
    await user.click(screen.getByRole('button', { name: `Vender ${nombre}` }));
    await user.type(screen.getByLabelText('Cantidad a vender'), cantidad);
    await user.click(screen.getByRole('button', { name: 'Confirmar venta' }));
  }

  it('actualiza el stock del listado después de una venta exitosa (HU03)', async () => {
    // 1ª carga: stock 10. Después de vender 3, el servidor devuelve stock 7.
    obtenerProductos.mockResolvedValueOnce([yerba]).mockResolvedValueOnce([{ ...yerba, stock: 7 }]);
    registrarVenta.mockResolvedValue({ ...yerba, stock: 7 });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('cell', { name: 'Yerba' });
    expect(celdaStock('Yerba')).toHaveTextContent('10');

    await venderDesdeElListado(user, 'Yerba', '3');

    expect(await screen.findByText(/Venta registrada: 3 unidades de «Yerba»/)).toBeInTheDocument();
    await vi.waitFor(() => expect(celdaStock('Yerba')).toHaveTextContent('7'));
    expect(registrarVenta).toHaveBeenCalledWith('1', 3);
    expect(obtenerProductos).toHaveBeenCalledTimes(2);
  });

  it('no vuelve a pedir el listado si la venta falla (HU03)', async () => {
    obtenerProductos.mockResolvedValue([yerba]);
    registrarVenta.mockRejectedValue(
      new ApiError('Stock insuficiente: se intentó vender 3 y hay 2 disponibles', 409)
    );
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('cell', { name: 'Yerba' });

    await venderDesdeElListado(user, 'Yerba', '3');

    expect(await screen.findByText(/Stock insuficiente/)).toBeInTheDocument();
    expect(obtenerProductos).toHaveBeenCalledTimes(1);
    expect(celdaStock('Yerba')).toHaveTextContent('10');
  });

  async function reponerDesdeElListado(user, nombre, cantidad) {
    await user.click(screen.getByRole('button', { name: `Reponer stock de ${nombre}` }));
    await user.type(screen.getByLabelText('Cantidad a reponer'), cantidad);
    await user.click(screen.getByRole('button', { name: 'Confirmar reposición' }));
  }

  it('actualiza el stock del listado después de una reposición exitosa (HU04)', async () => {
    // 1ª carga: stock 10. Después de reponer 5, el servidor devuelve stock 15.
    obtenerProductos.mockResolvedValueOnce([yerba]).mockResolvedValueOnce([{ ...yerba, stock: 15 }]);
    reponerStock.mockResolvedValue({ ...yerba, stock: 15 });
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('cell', { name: 'Yerba' });
    expect(celdaStock('Yerba')).toHaveTextContent('10');

    await reponerDesdeElListado(user, 'Yerba', '5');

    expect(await screen.findByText(/Reposición registrada: 5 unidades de «Yerba»/)).toBeInTheDocument();
    await vi.waitFor(() => expect(celdaStock('Yerba')).toHaveTextContent('15'));
    expect(reponerStock).toHaveBeenCalledWith('1', 5);
    expect(obtenerProductos).toHaveBeenCalledTimes(2);
  });

  it('no vuelve a pedir el listado si la reposición falla (HU04)', async () => {
    obtenerProductos.mockResolvedValue([yerba]);
    reponerStock.mockRejectedValue(new ApiError('El producto no existe', 404));
    const user = userEvent.setup();
    render(<App />);
    await screen.findByRole('cell', { name: 'Yerba' });

    await reponerDesdeElListado(user, 'Yerba', '5');

    expect(await screen.findByText(/El producto no existe/)).toBeInTheDocument();
    expect(obtenerProductos).toHaveBeenCalledTimes(1);
    expect(celdaStock('Yerba')).toHaveTextContent('10');
  });

  it('actualiza los productos con stock bajo después de una venta (HU05)', async () => {
    // Vender 8 deja Yerba con stock 2, por debajo del mínimo (3)
    obtenerProductos.mockResolvedValueOnce([yerba]).mockResolvedValueOnce([{ ...yerba, stock: 2 }]);
    obtenerProductosStockBajo.mockResolvedValueOnce([]).mockResolvedValueOnce([{ ...yerba, stock: 2 }]);
    registrarVenta.mockResolvedValue({ ...yerba, stock: 2 });
    const user = userEvent.setup();
    render(<App />);
    const seccion = screen.getByRole('region', { name: 'Productos con stock bajo' });
    expect(await within(seccion).findByText(/No hay alertas/)).toBeInTheDocument();

    await venderDesdeElListado(user, 'Yerba', '8');

    expect(await within(seccion).findByRole('cell', { name: 'Yerba' })).toBeInTheDocument();
    expect(obtenerProductosStockBajo).toHaveBeenCalledTimes(2);
  });
});
