import { render, screen, within } from '@testing-library/react';
import ProductList from './ProductList';
import { formatearPrecio } from '../utils/formato';

/**
 * Pruebas del componente ProductList (HU02).
 *
 * ProductList recibe los datos por props, así que cada estado se prueba
 * renderizándolo con las props correspondientes (sin llamar a la API).
 */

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
    it('muestra una tabla con las columnas nombre, precio, stock y stock mínimo', () => {
      renderizar({ productos });

      const encabezados = screen.getAllByRole('columnheader').map((th) => th.textContent);
      expect(encabezados).toEqual(['Nombre', 'Precio', 'Stock', 'Stock mínimo']);
    });

    it('muestra una fila por producto con todos sus datos', () => {
      renderizar({ productos });

      // La primera fila es la de encabezados
      const filas = screen.getAllByRole('row').slice(1);
      expect(filas).toHaveLength(2);

      const celdasYerba = within(filas[1]).getAllByRole('cell').map((td) => td.textContent);
      expect(celdasYerba).toEqual(['Yerba', formatearPrecio(1500), '10', '3']);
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
