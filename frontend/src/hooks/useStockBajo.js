import { useCallback, useEffect, useState } from 'react';
import { obtenerProductosStockBajo } from '../services/api';

/**
 * HU05: hook que obtiene desde la API los productos con stock bajo.
 *
 * Funciona igual que useProductos: devuelve { productos, cargando, error,
 * recargar }. App llama a recargar después de cada operación que cambia
 * el stock, para que las alertas estén siempre al día.
 */
export function useStockBajo() {
  const [productos, setProductos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);

  const recargar = useCallback(() => {
    return obtenerProductosStockBajo()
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
