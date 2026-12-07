import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductList from './ProductList';
import { formatearPrecio } from '../utils/formato';
import { registrarVenta, reponerStock } from '../services/api';

/**
 * Pruebas del componente ProductList (HU02, acción de venta de HU03 y
 * acción de reposición de HU04).
 *
 * ProductList recibe los datos por props, así que cada estado se prueba
 * renderizándolo con las props correspondientes. La API de ventas y de
 * reposición (usada por SaleForm y RestockForm) se simula.
 */
vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  registrarVenta: vi.fn(),
  reponerStock: vi.fn(),
}));

beforeEach(() => {
  registrarVenta.mockReset();
  reponerStock.mockReset();
});

const productos = [
  { _id: '1', nombre: 'Azúcar', precio: 900.5, stock: 0, stockMinimo: 5 },
  { _id: '2', nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3 },
];

// Props por defecto: listado cargado sin errores
function renderizar(props = {}) {
  return render(<ProductList productos={[]} cargando={false} error={null} {...props} />);
}

describe('ProductList (HU02: Consultar productos)', () => {
  it('muestra siempre el título de la sección', () => {
    renderizar();

    expect(screen.getByRole('heading', { name: 'Listado de productos' })).toBeInTheDocument();
  });

  describe('Estado de carga', () => {
    it('muestra un indicador de carga y no muestra la tabla', () => {
      renderizar({ cargando: true });

      expect(screen.getByRole('status')).toHaveTextContent('Cargando productos…');
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });
  });

  describe('Estado de error', () => {
    it('muestra un mensaje de error claro con el detalle recibido', () => {
      renderizar({ error: 'No se pudo conectar con el servidor.' });

      const alerta = screen.getByRole('alert');
      expect(alerta).toHaveTextContent('No se pudieron cargar los productos.');
      expect(alerta).toHaveTextContent('No se pudo conectar con el servidor.');
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
    });
  });

  describe('Estado vacío', () => {
    it('informa que no hay productos registrados', () => {
      renderizar({ productos: [] });

      expect(screen.getByText(/Todavía no hay productos registrados/)).toBeInTheDocument();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });

  describe('Listado exitoso', () => {
    it('muestra una tabla con las columnas nombre, precio, stock, stock mínimo y acciones', () => {
      renderizar({ productos });

      const encabezados = screen.getAllByRole('columnheader').map((th) => th.textContent);
      expect(encabezados).toEqual(['Nombre', 'Precio', 'Stock', 'Stock mínimo', 'Acciones']);
    });

    it('muestra una fila por producto con todos sus datos', () => {
      renderizar({ productos });

      // La primera fila es la de encabezados
      const filas = screen.getAllByRole('row').slice(1);
      expect(filas).toHaveLength(2);

      const celdasYerba = within(filas[1]).getAllByRole('cell');
      expect(celdasYerba.slice(0, 4).map((td) => td.textContent)).toEqual([
        'Yerba',
        formatearPrecio(1500),
        '10',
        '3',
      ]);
      // La última celda contiene las acciones disponibles
      const acciones = within(celdasYerba[4]).getAllByRole('button').map((b) => b.textContent);
      expect(acciones).toEqual(['Vender', 'Reponer stock']);
    });

    it('muestra el precio con formato de moneda', () => {
      renderizar({ productos });

      const filaAzucar = screen.getAllByRole('row')[1];
      // "$ 900,50": separador decimal con coma (el espacio puede ser no separable)
      expect(within(filaAzucar).getAllByRole('cell')[1]).toHaveTextContent(/^\$\s900,50$/);
    });

    it('muestra un stock igual a cero (no lo deja vacío)', () => {
      renderizar({ productos });

      const filaAzucar = screen.getAllByRole('row')[1];
      expect(within(filaAzucar).getAllByRole('cell')[2]).toHaveTextContent('0');
    });

    it('muestra la cantidad de productos en singular o en plural', () => {
      const { rerender } = renderizar({ productos });
      expect(screen.getByText('2 productos')).toBeInTheDocument();

      rerender(<ProductList productos={[productos[0]]} cargando={false} error={null} />);
      expect(screen.getByText('1 producto')).toBeInTheDocument();
    });
  });
});

describe('ProductList: acción de venta (HU03)', () => {
  const botonVender = (nombre) => screen.getByRole('button', { name: `Vender ${nombre}` });
  const formularioVenta = (nombre) => screen.queryByRole('form', { name: `Registrar venta de ${nombre}` });

  function renderizarConVentas(props = {}) {
    const user = userEvent.setup();
    const onVentaRegistrada = vi.fn();
    render(
      <ProductList
        productos={productos}
        cargando={false}
        error={null}
        onVentaRegistrada={onVentaRegistrada}
        {...props}
      />
    );
    return { user, onVentaRegistrada };
  }

  it('muestra un botón «Vender» por producto, deshabilitado si no hay stock', () => {
    renderizarConVentas();

    expect(botonVender('Yerba')).toBeEnabled();
    expect(botonVender('Azúcar')).toBeDisabled(); // stock 0
  });

  it('abre el formulario de venta del producto elegido', async () => {
    const { user } = renderizarConVentas();
    expect(formularioVenta('Yerba')).not.toBeInTheDocument();

    await user.click(botonVender('Yerba'));

    expect(formularioVenta('Yerba')).toBeInTheDocument();
    expect(botonVender('Yerba')).toHaveAttribute('aria-expanded', 'true');
  });

  it('mantiene abierto un solo formulario de venta a la vez', async () => {
    const otros = [...productos, { _id: '3', nombre: 'Café', precio: 4200, stock: 5, stockMinimo: 2 }];
    const { user } = renderizarConVentas({ productos: otros });

    await user.click(botonVender('Yerba'));
    await user.click(botonVender('Café'));

    expect(formularioVenta('Café')).toBeInTheDocument();
    expect(formularioVenta('Yerba')).not.toBeInTheDocument();
  });

  it('cierra el formulario al presionar «Cancelar» o «Vender» de nuevo', async () => {
    const { user } = renderizarConVentas();

    await user.click(botonVender('Yerba'));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(formularioVenta('Yerba')).not.toBeInTheDocument();

    await user.click(botonVender('Yerba'));
    await user.click(botonVender('Yerba'));
    expect(formularioVenta('Yerba')).not.toBeInTheDocument();
  });

  it('tras una venta exitosa: muestra la confirmación, cierra el formulario y avisa al padre', async () => {
    const actualizado = { ...productos[1], stock: 7 };
    registrarVenta.mockResolvedValue(actualizado);
    const { user, onVentaRegistrada } = renderizarConVentas();

    await user.click(botonVender('Yerba'));
    await user.type(screen.getByLabelText('Cantidad a vender'), '3');
    await user.click(screen.getByRole('button', { name: 'Confirmar venta' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Venta registrada: 3 unidades de «Yerba». Stock restante: 7.'
    );
    expect(formularioVenta('Yerba')).not.toBeInTheDocument();
    expect(onVentaRegistrada).toHaveBeenCalledTimes(1);
    expect(onVentaRegistrada).toHaveBeenCalledWith(actualizado);
  });

  it('usa el singular en la confirmación cuando se vende una unidad', async () => {
    registrarVenta.mockResolvedValue({ ...productos[1], stock: 9 });
    const { user } = renderizarConVentas();

    await user.click(botonVender('Yerba'));
    await user.type(screen.getByLabelText('Cantidad a vender'), '1');
    await user.click(screen.getByRole('button', { name: 'Confirmar venta' }));

    expect(await screen.findByRole('status')).toHaveTextContent('Venta registrada: 1 unidad de «Yerba».');
  });

  it('oculta la confirmación anterior al abrir otra venta', async () => {
    registrarVenta.mockResolvedValue({ ...productos[1], stock: 7 });
    const { user } = renderizarConVentas();
    await user.click(botonVender('Yerba'));
    await user.type(screen.getByLabelText('Cantidad a vender'), '3');
    await user.click(screen.getByRole('button', { name: 'Confirmar venta' }));
    await screen.findByRole('status');

    await user.click(botonVender('Yerba'));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});

describe('ProductList: acción de reposición (HU04)', () => {
  const botonReponer = (nombre) => screen.getByRole('button', { name: `Reponer stock de ${nombre}` });
  const botonVender = (nombre) => screen.getByRole('button', { name: `Vender ${nombre}` });
  const formularioReposicion = (nombre) => screen.queryByRole('form', { name: `Reponer stock de ${nombre}` });
  const formularioVenta = (nombre) => screen.queryByRole('form', { name: `Registrar venta de ${nombre}` });

  function renderizarConReposiciones(props = {}) {
    const user = userEvent.setup();
    const onReposicionRegistrada = vi.fn();
    const onVentaRegistrada = vi.fn();
    render(
      <ProductList
        productos={productos}
        cargando={false}
        error={null}
        onVentaRegistrada={onVentaRegistrada}
        onReposicionRegistrada={onReposicionRegistrada}
        {...props}
      />
    );
    return { user, onReposicionRegistrada, onVentaRegistrada };
  }

  async function reponerDesdeElListado(user, nombre, cantidad) {
    await user.click(botonReponer(nombre));
    await user.type(screen.getByLabelText('Cantidad a reponer'), cantidad);
    await user.click(screen.getByRole('button', { name: 'Confirmar reposición' }));
  }

  it('muestra un botón «Reponer stock» por producto, habilitado incluso sin stock', () => {
    renderizarConReposiciones();

    expect(botonReponer('Yerba')).toBeEnabled();
    expect(botonReponer('Azúcar')).toBeEnabled(); // stock 0: justamente se necesita reponer
  });

  it('abre el formulario de reposición del producto elegido', async () => {
    const { user } = renderizarConReposiciones();
    expect(formularioReposicion('Azúcar')).not.toBeInTheDocument();

    await user.click(botonReponer('Azúcar'));

    expect(formularioReposicion('Azúcar')).toBeInTheDocument();
    expect(botonReponer('Azúcar')).toHaveAttribute('aria-expanded', 'true');
  });

  it('mantiene un solo formulario abierto entre venta y reposición', async () => {
    const { user } = renderizarConReposiciones();

    await user.click(botonVender('Yerba'));
    expect(formularioVenta('Yerba')).toBeInTheDocument();

    await user.click(botonReponer('Yerba'));
    expect(formularioReposicion('Yerba')).toBeInTheDocument();
    expect(formularioVenta('Yerba')).not.toBeInTheDocument();

    await user.click(botonVender('Yerba'));
    expect(formularioVenta('Yerba')).toBeInTheDocument();
    expect(formularioReposicion('Yerba')).not.toBeInTheDocument();
  });

  it('cierra el formulario al presionar «Cancelar» o «Reponer stock» de nuevo', async () => {
    const { user } = renderizarConReposiciones();

    await user.click(botonReponer('Yerba'));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(formularioReposicion('Yerba')).not.toBeInTheDocument();

    await user.click(botonReponer('Yerba'));
    await user.click(botonReponer('Yerba'));
    expect(formularioReposicion('Yerba')).not.toBeInTheDocument();
  });

  it('tras una reposición exitosa: muestra la confirmación, cierra el formulario y avisa al padre', async () => {
    const actualizado = { ...productos[0], stock: 12 };
    reponerStock.mockResolvedValue(actualizado);
    const { user, onReposicionRegistrada, onVentaRegistrada } = renderizarConReposiciones();

    await reponerDesdeElListado(user, 'Azúcar', '12');

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Reposición registrada: 12 unidades de «Azúcar». Stock actual: 12.'
    );
    expect(formularioReposicion('Azúcar')).not.toBeInTheDocument();
    expect(onReposicionRegistrada).toHaveBeenCalledTimes(1);
    expect(onReposicionRegistrada).toHaveBeenCalledWith(actualizado);
    expect(onVentaRegistrada).not.toHaveBeenCalled();
  });

  it('usa el singular en la confirmación cuando se repone una unidad', async () => {
    reponerStock.mockResolvedValue({ ...productos[1], stock: 11 });
    const { user } = renderizarConReposiciones();

    await reponerDesdeElListado(user, 'Yerba', '1');

    expect(await screen.findByRole('status')).toHaveTextContent('Reposición registrada: 1 unidad de «Yerba».');
  });

  it('oculta la confirmación anterior al abrir otro formulario', async () => {
    reponerStock.mockResolvedValue({ ...productos[1], stock: 15 });
    const { user } = renderizarConReposiciones();
    await reponerDesdeElListado(user, 'Yerba', '5');
    await screen.findByRole('status');

    await user.click(botonVender('Yerba'));

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
