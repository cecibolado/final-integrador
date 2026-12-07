import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import ProductForm from './ProductForm';
import { crearProducto, ApiError, MENSAJE_SIN_CONEXION } from '../services/api';

/**
 * Pruebas del componente ProductForm (HU01).
 *
 * La capa de API se reemplaza por un "mock" (simulación): así las pruebas
 * no dependen del backend y se puede controlar qué responde el servidor.
 * Se conservan las piezas reales (ApiError, mensajes) con importOriginal.
 */
vi.mock('../services/api', async (importOriginal) => ({
  ...(await importOriginal()),
  crearProducto: vi.fn(),
}));

// Atajos para obtener los elementos como los ve el usuario: por su etiqueta
const campo = {
  nombre: () => screen.getByLabelText('Nombre'),
  precio: () => screen.getByLabelText('Precio ($)'),
  stock: () => screen.getByLabelText('Stock actual'),
  stockMinimo: () => screen.getByLabelText('Stock mínimo'),
};
const botonRegistrar = () => screen.getByRole('button', { name: /registrar producto|registrando/i });

// Renderiza el formulario y devuelve un "usuario" que puede escribir y hacer clic
function renderizar() {
  const user = userEvent.setup();
  render(<ProductForm />);
  return user;
}

// Completa el formulario; un valor '' deja el campo vacío
async function completar(user, { nombre = 'Yerba', precio = '1500', stock = '10', stockMinimo = '3' } = {}) {
  if (nombre) await user.type(campo.nombre(), nombre);
  if (precio) await user.type(campo.precio(), precio);
  if (stock) await user.type(campo.stock(), stock);
  if (stockMinimo) await user.type(campo.stockMinimo(), stockMinimo);
}

beforeEach(() => {
  crearProducto.mockReset();
});

describe('ProductForm (HU01: Registrar un producto)', () => {
  describe('Renderizado', () => {
    it('muestra el título, los cuatro campos con su etiqueta y el botón', () => {
      renderizar();

      expect(screen.getByRole('heading', { name: 'Registrar producto' })).toBeInTheDocument();
      expect(campo.nombre()).toBeInTheDocument();
      expect(campo.precio()).toBeInTheDocument();
      expect(campo.stock()).toBeInTheDocument();
      expect(campo.stockMinimo()).toBeInTheDocument();
      expect(botonRegistrar()).toBeEnabled();
    });

    it('los campos comienzan vacíos y sin mensajes', () => {
      renderizar();

      expect(campo.nombre()).toHaveValue('');
      expect(campo.precio()).toHaveValue(null); // input numérico vacío
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
      expect(screen.queryByRole('status')).not.toBeInTheDocument();
    });
  });

  describe('Validación de campos obligatorios', () => {
    it('muestra un error por cada campo vacío y no envía la petición', async () => {
      const user = renderizar();

      await user.click(botonRegistrar());

      expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
      expect(screen.getByText('El precio es obligatorio')).toBeInTheDocument();
      expect(screen.getByText('El stock es obligatorio')).toBeInTheDocument();
      expect(screen.getByText('El stock mínimo es obligatorio')).toBeInTheDocument();
      expect(crearProducto).not.toHaveBeenCalled();
    });

    it('marca los campos con error como inválidos (accesibilidad)', async () => {
      const user = renderizar();

      await user.click(botonRegistrar());

      expect(campo.nombre()).toHaveAttribute('aria-invalid', 'true');
      expect(campo.nombre()).toHaveAccessibleDescription('El nombre es obligatorio');
    });

    it('rechaza un nombre formado solo por espacios', async () => {
      const user = renderizar();
      await completar(user, { nombre: '   ' });

      await user.click(botonRegistrar());

      expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();
      expect(crearProducto).not.toHaveBeenCalled();
    });

    it('borra el error de un campo cuando el usuario lo corrige', async () => {
      const user = renderizar();
      await user.click(botonRegistrar());
      expect(screen.getByText('El nombre es obligatorio')).toBeInTheDocument();

      await user.type(campo.nombre(), 'Café');

      expect(screen.queryByText('El nombre es obligatorio')).not.toBeInTheDocument();
    });
  });

  describe('Rechazo de valores inválidos', () => {
    it.each([
      ['precio igual a cero', { precio: '0' }, 'El precio debe ser mayor que 0'],
      ['precio negativo', { precio: '-10' }, 'El precio debe ser mayor que 0'],
      ['stock negativo', { stock: '-1' }, 'El stock no puede ser negativo'],
      ['stock con decimales', { stock: '2.5' }, 'El stock debe ser un número entero'],
      ['stock mínimo negativo', { stockMinimo: '-3' }, 'El stock mínimo no puede ser negativo'],
      ['stock mínimo con decimales', { stockMinimo: '1.5' }, 'El stock mínimo debe ser un número entero'],
    ])('rechaza %s', async (_desc, valores, mensaje) => {
      const user = renderizar();
      await completar(user, valores);

      await user.click(botonRegistrar());

      expect(screen.getByText(mensaje)).toBeInTheDocument();
      expect(crearProducto).not.toHaveBeenCalled();
    });
  });

  describe('Envío de datos', () => {
    it('envía los datos convertidos al formato de la API (números y nombre sin espacios)', async () => {
      crearProducto.mockResolvedValue({ _id: '1', nombre: 'Yerba', precio: 1500.5, stock: 10, stockMinimo: 0 });
      const user = renderizar();
      await completar(user, { nombre: '  Yerba  ', precio: '1500.5', stock: '10', stockMinimo: '0' });

      await user.click(botonRegistrar());

      expect(crearProducto).toHaveBeenCalledTimes(1);
      expect(crearProducto).toHaveBeenCalledWith({
        nombre: 'Yerba',
        precio: 1500.5,
        stock: 10,
        stockMinimo: 0,
      });
    });

    it('muestra un mensaje de éxito y limpia el formulario cuando el servidor responde 201', async () => {
      crearProducto.mockResolvedValue({ _id: '1', nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3 });
      const user = renderizar();
      await completar(user);

      await user.click(botonRegistrar());

      expect(await screen.findByRole('status')).toHaveTextContent('Producto «Yerba» registrado correctamente.');
      expect(campo.nombre()).toHaveValue('');
      expect(campo.precio()).toHaveValue(null);
      expect(campo.stock()).toHaveValue(null);
      expect(campo.stockMinimo()).toHaveValue(null);
    });

    it('avisa al componente padre con el producto creado (onProductoCreado)', async () => {
      const creado = { _id: '1', nombre: 'Yerba', precio: 1500, stock: 10, stockMinimo: 3 };
      crearProducto.mockResolvedValue(creado);
      const onProductoCreado = vi.fn();
      const user = userEvent.setup();
      render(<ProductForm onProductoCreado={onProductoCreado} />);
      await completar(user);

      await user.click(botonRegistrar());

      await screen.findByRole('status');
      expect(onProductoCreado).toHaveBeenCalledTimes(1);
      expect(onProductoCreado).toHaveBeenCalledWith(creado);
    });

    it('no avisa al componente padre si el registro falla', async () => {
      crearProducto.mockRejectedValue(new ApiError(MENSAJE_SIN_CONEXION, 0));
      const onProductoCreado = vi.fn();
      const user = userEvent.setup();
      render(<ProductForm onProductoCreado={onProductoCreado} />);
      await completar(user);

      await user.click(botonRegistrar());

      await screen.findByRole('alert');
      expect(onProductoCreado).not.toHaveBeenCalled();
    });

    it('deshabilita el botón mientras se procesa y evita envíos duplicados', async () => {
      // Promesa que no se resuelve hasta que la prueba lo indique
      let resolver;
      crearProducto.mockReturnValue(new Promise((resolve) => { resolver = resolve; }));
      const user = renderizar();
      await completar(user);

      await user.click(botonRegistrar());

      expect(botonRegistrar()).toBeDisabled();
      expect(botonRegistrar()).toHaveTextContent('Registrando…');

      // Un segundo clic (o Enter) mientras se procesa no genera otra petición
      await user.click(botonRegistrar());
      await user.type(campo.nombre(), '{Enter}');
      expect(crearProducto).toHaveBeenCalledTimes(1);

      // Al terminar la petición, el botón vuelve a habilitarse
      resolver({ _id: '1', nombre: 'Yerba' });
      expect(await screen.findByRole('status')).toBeInTheDocument();
      expect(botonRegistrar()).toBeEnabled();
    });
  });

  describe('Errores del servidor', () => {
    it('muestra los mensajes de un error 400 y conserva los datos ingresados', async () => {
      crearProducto.mockRejectedValue(
        new ApiError(
          'El precio debe ser un número mayor que cero. El stock debe ser un número entero mayor o igual a cero',
          400
        )
      );
      const user = renderizar();
      await completar(user);

      await user.click(botonRegistrar());

      const alerta = await screen.findByRole('alert');
      expect(alerta).toHaveTextContent('No se pudo registrar el producto.');
      // Cada mensaje del backend se muestra como un elemento de la lista
      expect(screen.getByText('El precio debe ser un número mayor que cero')).toBeInTheDocument();
      expect(screen.getByText('El stock debe ser un número entero mayor o igual a cero')).toBeInTheDocument();
      // Los datos no se borran, para que el usuario pueda corregirlos
      expect(campo.nombre()).toHaveValue('Yerba');
      expect(botonRegistrar()).toBeEnabled();
    });

    it('informa un error de conexión sin romper la aplicación', async () => {
      crearProducto.mockRejectedValue(new ApiError(MENSAJE_SIN_CONEXION, 0));
      const user = renderizar();
      await completar(user);

      await user.click(botonRegistrar());

      expect(await screen.findByRole('alert')).toHaveTextContent('No se pudo conectar con el servidor');
      expect(campo.nombre()).toHaveValue('Yerba');
      expect(botonRegistrar()).toBeEnabled();
    });

    it('oculta el mensaje de error anterior al registrar correctamente', async () => {
      crearProducto
        .mockRejectedValueOnce(new ApiError(MENSAJE_SIN_CONEXION, 0))
        .mockResolvedValueOnce({ _id: '1', nombre: 'Yerba' });
      const user = renderizar();
      await completar(user);

      await user.click(botonRegistrar());
      expect(await screen.findByRole('alert')).toBeInTheDocument();

      await user.click(botonRegistrar());
      expect(await screen.findByRole('status')).toBeInTheDocument();
      expect(screen.queryByRole('alert')).not.toBeInTheDocument();
    });
  });
});
