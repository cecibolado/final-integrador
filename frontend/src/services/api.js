/**
 * Capa de acceso a la API del backend.
 *
 * Todas las llamadas HTTP del frontend se centralizan en este archivo.
 * Las funciones para cada historia de usuario se agregan a partir de HU01.
 */
export const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';
