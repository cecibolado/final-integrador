import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import RestockForm from './RestockForm';
import { reponerStock, ApiError, MENSAJE_SIN_CONEXION } from '../services/api';

/**
 * Pruebas del componente RestockForm (HU04: Reponer stock).
 * La API se simula para controlar la respuesta del servidor.
 */
vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  reponerStock: vi.fn(),
}));

const producto = { _id: 'abc', nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3 };

const campoCantidad = () => screen.getByLabelText('Cantidad a reponer');
const botonConfirmar = () => screen.getByRole('button', { name: /confirmar reposición|registrando/i });

function renderizar(props = {}) {
  const user = userEvent.setup();
  const onReposicionRegistrada = vi.fn();
  const onCancelar = vi.fn();
  render(
    <RestockForm
      producto={producto}
      onReposicionRegistrada={onReposicionRegistrada}
      onCancelar={onCancelar}
      {...props}
    />
  );
  return { user, onReposicionRegistrada, onCancelar };
}

async function reponer(user, cantidad) {
  await user.type(campoCantidad(), cantidad);
  await user.click(botonConfirmar());
}

beforeEach(() => {
  reponerStock.mockReset();
});

describe('RestockForm (HU04: Reponer stock)', () => {
  describe('Renderizado', () => {
    it('muestra el producto, su stock actual, el campo de cantidad y los botones', () => {
      renderizar();

      expect(screen.getByRole('form', { name: 'Reponer stock de Yerba' })).toBeInTheDocument();
      expect(screen.getByText(/Stock actual: 10/)).toBeInTheDocument();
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
    ])('rechaza una cantidad %s sin llamar a la API', async (_desc, cantidad, mensaje) => {
      const { user } = renderizar();

      if (cantidad) await user.type(campoCantidad(), cantidad);
      await user.click(botonConfirmar());

      expect(screen.getByText(mensaje)).toBeInTheDocument();
      expect(reponerStock).not.toHaveBeenCalled();
    });

    it('acepta cantidades mayores que el stock actual (la reposición no tiene máximo)', async () => {
      reponerStock.mockResolvedValue({ ...producto, stock: 510 });
      const { user } = renderizar();

      await reponer(user, '500');

      expect(screen.queryByText(/No hay stock suficiente/)).not.toBeInTheDocument();
      expect(reponerStock).toHaveBeenCalledWith('abc', 500);
    });

    it('permite reponer un producto sin stock', async () => {
      reponerStock.mockResolvedValue({ ...producto, stock: 5 });
      const { user } = renderizar({ producto: { ...producto, stock: 0 } });

      await reponer(user, '5');

      expect(reponerStock).toHaveBeenCalledWith('abc', 5);
    });

    it('borra el error cuando el usuario corrige la cantidad', async () => {
      const { user } = renderizar();
      await user.click(botonConfirmar());
      expect(screen.getByText('La cantidad es obligatoria')).toBeInTheDocument();

      await user.type(campoCantidad(), '3');

      expect(screen.queryByText('La cantidad es obligatoria')).not.toBeInTheDocument();
    });
  });

  describe('Reposición exitosa', () => {
    it('envía el id del producto y la cantidad como número', async () => {
      reponerStock.mockResolvedValue({ ...producto, stock: 15 });
      const { user } = renderizar();

      await reponer(user, '5');

      expect(reponerStock).toHaveBeenCalledTimes(1);
      expect(reponerStock).toHaveBeenCalledWith('abc', 5);
    });

    it('avisa al componente padre con el producto actualizado y la cantidad repuesta', async () => {
      const actualizado = { ...producto, stock: 15 };
      reponerStock.mockResolvedValue(actualizado);
      const { user, onReposicionRegistrada } = renderizar();

      await reponer(user, '5');

      expect(onReposicionRegistrada).toHaveBeenCalledWith(actualizado, 5);
    });
  });

  describe('Errores del servidor', () => {
    it.each([
      ['producto inexistente (404)', new ApiError('El producto no existe', 404)],
      ['datos inválidos (400)', new ApiError('La cantidad debe ser un número entero mayor que cero', 400)],
      ['falta de conexión', new ApiError(MENSAJE_SIN_CONEXION, 0)],
    ])('muestra el error de %s y no avisa al padre', async (_desc, error) => {
      reponerStock.mockRejectedValue(error);
      const { user, onReposicionRegistrada } = renderizar();

      await reponer(user, '5');

      const alerta = await screen.findByRole('alert');
      expect(alerta).toHaveTextContent('No se pudo reponer el stock.');
      expect(alerta).toHaveTextContent(error.message);
      expect(onReposicionRegistrada).not.toHaveBeenCalled();
      expect(campoCantidad()).toHaveValue(5);
      expect(botonConfirmar()).toBeEnabled();
    });
  });

  describe('Envíos duplicados', () => {
    it('deshabilita los botones mientras se procesa y envía una sola petición', async () => {
      let resolver;
      reponerStock.mockReturnValue(new Promise((resolve) => { resolver = resolve; }));
      const { user, onReposicionRegistrada } = renderizar();

      await reponer(user, '5');

      expect(botonConfirmar()).toBeDisabled();
      expect(botonConfirmar()).toHaveTextContent('Registrando…');
      expect(screen.getByRole('button', { name: 'Cancelar' })).toBeDisabled();

      await user.click(botonConfirmar());
      await user.type(campoCantidad(), '{Enter}');
      expect(reponerStock).toHaveBeenCalledTimes(1);

      resolver({ ...producto, stock: 15 });
      await vi.waitFor(() => expect(onReposicionRegistrada).toHaveBeenCalledTimes(1));
    });
  });

  describe('Cancelar', () => {
    it('llama a onCancelar sin reponer stock', async () => {
      const { user, onCancelar } = renderizar();

      await user.type(campoCantidad(), '5');
      await user.click(screen.getByRole('button', { name: 'Cancelar' }));

      expect(onCancelar).toHaveBeenCalledTimes(1);
      expect(reponerStock).not.toHaveBeenCalled();
    });
  });
});
