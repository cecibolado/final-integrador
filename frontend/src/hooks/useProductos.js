import { useCallback, useEffect, useState } from 'react';
import { obtenerProductos } from '../services/api';

/**
 * Hook personalizado que obtiene el listado de productos desde la API.
 *
 * Un "hook" agrupa estado y lógica reutilizable de React. Este devuelve:
 * - productos: array con los productos obtenidos.
 * - cargando: true mientras se espera la PRIMERA respuesta.
 * - error: mensaje de error o null.
 * - recargar: función para volver a pedir el listado (por ejemplo,
 *   después de registrar un producto).
 *
 * Al recargar se reemplaza el array completo con lo que devuelve el
 * servidor: así el listado nunca tiene productos duplicados.
 */
export function useProductos() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const recargar = useCallback(() => {
    // Los estados se actualizan cuando llega la respuesta (then/catch/finally)
    return obtenerProductos()
      .then((datos) => {
        setProductos(datos);
        setError(null);
      })
      .catch((err) => {
        setError(err.message);
      })
      .finally(() => {
        setCargando(false);
      });
  }, []);

  // Se ejecuta una vez, cuando el componente aparece en pantalla
  useEffect(() => {
    recargar();
  }, [recargar]);

  return { productos, cargando, error, recargar };
}
