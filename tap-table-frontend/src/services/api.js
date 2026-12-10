import axios from 'axios';

// Clave con la que guardamos la sesión en el navegador
export const TOKEN_KEY = 'taptable_token';

// Cliente HTTP único para toda la app.
// La URL del backend sale de VITE_API_URL (ver .env.example); en local
// cae a localhost:3001, así no hay direcciones escritas a mano por las páginas.
const api = axios.create({
  baseURL: `${import.meta.env.VITE_API_URL || 'http://localhost:3001'}/api`,
});

// Lee el token guardado. Algunos navegadores bloquean localStorage
// (modo privado estricto), por eso va envuelto en try/catch.
export const leerToken = () => {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
};

export const guardarToken = (token) => {
  try {
    if (token) localStorage.setItem(TOKEN_KEY, token);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Sin almacenamiento la sesión dura lo que dure la pestaña: aceptable
  }
};

// Antes de cada petición, añade "Authorization: Bearer <token>" si hay sesión
api.interceptors.request.use((config) => {
  const token = leerToken();
  if (token) config.headers.Authorization = `Bearer ${token}`;
  return config;
});

// Si el backend responde 401 (token caducado o inválido) fuera del login,
// cerramos la sesión y volvemos a la pantalla de acceso.
api.interceptors.response.use(
  (response) => response,
  (error) => {
    const esLogin = error.config?.url?.includes('/auth/login');
    if (error.response?.status === 401 && !esLogin) {
      guardarToken(null);
      if (window.location.pathname !== '/') window.location.assign('/');
    }
    return Promise.reject(error);
  }
);

// Saca un mensaje legible del error de la API para enseñarlo en pantalla
export const mensajeDeError = (error, porDefecto) =>
  error?.response?.data?.message || porDefecto;

export default api;
