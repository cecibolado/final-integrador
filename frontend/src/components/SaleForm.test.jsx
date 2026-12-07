import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import SaleForm from './SaleForm';
import { registrarVenta, ApiError, MENSAJE_SIN_CONEXION } from '../services/api';

/**
 * Pruebas del componente SaleForm (HU03: Registrar una venta).
 * La API se simula para controlar la respuesta del servidor.
 */
vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  registrarVenta: vi.fn(),
}));

const producto = { _id: 'abc', nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3 };

const campoCantidad = () => screen.getByLabelText('Cantidad a vender');
const botonConfirmar = () => screen.getByRole('button', { name: /confirmar venta|registrando/i });

function renderizar(props = {}) {
  const user = userEvent.setup();
  const onVentaRegistrada = vi.fn();
  const onCancelar = vi.fn();
  render(
    <SaleForm producto={producto} onVentaRegistrada={onVentaRegistrada} onCancelar={onCancelar} {...props} />
  );
  return { user, onVentaRegistrada, onCancelar };
}

// Escribe la cantidad y confirma la venta
async function vender(user, cantidad) {
  await user.type(campoCantidad(), cantidad);
  await user.click(botonConfirmar());
}

beforeEach(() => {
  registrarVenta.mockReset();
});

describe('SaleForm (HU03: Registrar una venta)', () => {
  describe('Renderizado', () => {
    it('muestra el producto, su stock disponible, el campo de cantidad y los botones', () => {
      renderizar();

      expect(screen.getByRole('form', { name: 'Registrar venta de Yerba' })).toBeInTheDocument();
      expect(screen.getByText(/Stock disponible: 10/)).toBeInTheDocument();
      expect(campoCantidad()).toBeInTheDocument();
      expect(botonConfirmar()).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeEnabled();
    });

    it('enfoca el campo de cantidad al abrirse', () => {
      renderizar();

      expect(campoCantidad()).toHaveFocus();
    });
  });

  describe('Validación de la cantidad', () => {
    it.each([
      ['vacía', '', 'La cantidad es obligatoria'],
      ['igual a cero', '0', 'La cantidad debe ser mayor que cero'],
      ['negativa', '-2', 'La cantidad debe ser mayor que cero'],
      ['con decimales', '2.5', 'La cantidad debe ser un número entero'],
      ['mayor que el stock disponible', '11', 'No hay stock suficiente: hay 10 disponibles'],
    ])('rechaza una cantidad %s sin llamar a la API', async (_desc, cantidad, mensaje) => {
      const { user } = renderizar();

      if (cantidad) await user.type(campoCantidad(), cantidad);
      await user.click(botonConfirmar());

      expect(screen.getByText(mensaje)).toBeInTheDocument();
      expect(registrarVenta).not.toHaveBeenCalled();
    });

    it('borra el error cuando el usuario corrige la cantidad', async () => {
      const { user } = renderizar();
      await user.click(botonConfirmar());
      expect(screen.getByText('La cantidad es obligatoria')).toBeInTheDocument();

      await user.type(campoCantidad(), '3');

      expect(screen.queryByText('La cantidad es obligatoria')).not.toBeInTheDocument();
    });
  });

  describe('Venta exitosa', () => {
    it('envía el id del producto y la cantidad como número', async () => {
      registrarVenta.mockResolvedValue({ ...producto, stock: 7 });
      const { user } = renderizar();

      await vender(user, '3');

      expect(registrarVenta).toHaveBeenCalledTimes(1);
      expect(registrarVenta).toHaveBeenCalledWith('abc', 3);
    });

    it('avisa al componente padre con el producto actualizado y la cantidad vendida', async () => {
      const actualizado = { ...producto, stock: 7 };
      registrarVenta.mockResolvedValue(actualizado);
      const { user, onVentaRegistrada } = renderizar();

      await vender(user, '3');

      expect(onVentaRegistrada).toHaveBeenCalledWith(actualizado, 3);
    });

    it('permite vender exactamente todo el stock disponible', async () => {
      registrarVenta.mockResolvedValue({ ...producto, stock: 0 });
      const { user, onVentaRegistrada } = renderizar();

      await vender(user, '10');

      expect(registrarVenta).toHaveBeenCalledWith('abc', 10);
      expect(onVentaRegistrada).toHaveBeenCalledWith({ ...producto, stock: 0 }, 10);
    });
  });

  describe('Errores del servidor', () => {
    it.each([
      ['stock insuficiente (409)', new ApiError('Stock insuficiente: se intentó vender 3 y hay 2 disponibles', 409)],
      ['producto inexistente (404)', new ApiError('El producto no existe', 404)],
      ['falta de conexión', new ApiError(MENSAJE_SIN_CONEXION, 0)],
    ])('muestra el error de %s y no avisa al padre', async (_desc, error) => {
      registrarVenta.mockRejectedValue(error);
      const { user, onVentaRegistrada } = renderizar();

      await vender(user, '3');

      const alerta = await screen.findByRole('alert');
      expect(alerta).toHaveTextContent('No se pudo registrar la venta.');
      expect(alerta).toHaveTextContent(error.message);
      expect(onVentaRegistrada).not.toHaveBeenCalled();
      // Se conserva la cantidad y se puede reintentar
      expect(campoCantidad()).toHaveValue(3);
      expect(botonConfirmar()).toBeEnabled();
    });
  });

  describe('Envíos duplicados', () => {
    it('deshabilita los botones mientras se procesa y envía una sola petición', async () => {
      let resolver;
      registrarVenta.mockReturnValue(new Promise((resolve) => { resolver = resolve; }));
      const { user, onVentaRegistrada } = renderizar();

      await vender(user, '3');

      expect(botonConfirmar()).toBeDisabled();
      expect(botonConfirmar()).toHaveTextContent('Registrando…');
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();

      await user.click(botonConfirmar());
      await user.type(campoCantidad(), '{Enter}');
      expect(registrarVenta).toHaveBeenCalledTimes(1);

      resolver({ ...producto, stock: 7 });
      await vi.waitFor(() => expect(onVentaRegistrada).toHaveBeenCalledTimes(1));
    });
  });

  describe('Cancelar', () => {
    it('llama a onCancelar sin registrar la venta', async () => {
      const { user, onCancelar } = renderizar();

      await user.type(campoCantidad(), '3');
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(onCancelar).toHaveBeenCalledTimes(1);
      expect(registrarVenta).not.toHaveBeenCalled();
    });
  });
});
