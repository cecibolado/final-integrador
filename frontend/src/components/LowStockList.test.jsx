import { render, screen, within } from '@testing-library/react';
import LowStockList from './LowStockList';
import { formatearPrecio } from '../utils/formato';

/**
 * Pruebas del componente LowStockList (HU05).
 *
 * Es un componente de presentación: cada estado se prueba renderizándolo
 * con las props correspondientes (no llama a la API).
 */
describe('LowStockList (HU05: productos con stock bajo)', () => {
  it('muestra la sección identificada y los datos de cada producto con stock bajo', () => {
    const productos = [
      { _id: '1', nombre: 'Arroz', precio: 900.5, stock: 0, stockMinimo: 4 },
      { _id: '2', nombre: 'Café', precio: 4200, stock: 3, stockMinimo: 3 },
    ];
    render(<LowStockList productos={productos} cargando={false} error={null} />);

    const seccion = screen.getByRole('region', { name: 'Productos con stock bajo' });
    const filas = within(seccion).getAllByRole('row');
    expect(filas).toHaveLength(3); // encabezado + 2 productos

    const celdas = (fila) => within(fila).getAllByRole('cell').map((c) => c.textContent);
    expect(celdas(filas[1])).toEqual(['Arroz', formatearPrecio(900.5), '0', '4']);
    expect(celdas(filas[2])).toEqual(['Café', formatearPrecio(4200), '3', '3']);
    expect(within(seccion).getByText('2 alertas')).toBeInTheDocument();
  });

  it('muestra un mensaje claro cuando no hay productos con stock bajo', () => {
    render(<LowStockList productos={[]} cargando={false} error={null} />);

    expect(
      screen.getByText('No hay alertas: todos los productos tienen stock por encima del mínimo.')
    ).toBeInTheDocument();
    expect(screen.queryByRole('table')).not.toBeInTheDocument();
  });

  it('muestra el error si no se pudo obtener la información', () => {
    render(<LowStockList productos={[]} cargando={false} error="Error interno del servidor" />);

    const alerta = screen.getByRole('alert');
    expect(alerta).toHaveTextContent('No se pudieron cargar los productos con stock bajo.');
    expect(alerta).toHaveTextContent('Error interno del servidor');
  });
});
