import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { guardarToken, leerToken } from '../services/api';
import { AuthContext } from './sesion';

// Contexto con la sesión: quién ha entrado y funciones para entrar/salir.
// Cualquier componente lo lee con el hook useAuth() (ver context/useAuth.js).

export function AuthProvider({ children }) {
  const [usuario, setUsuario] = useState(null);
  // Mientras comprobamos un token guardado no sabemos si hay sesión:
  // así evitamos mandar al login a alguien que ya estaba dentro.
  const [comprobando, setComprobando] = useState(() => Boolean(leerToken()));

  // Al cargar la app, si hay token guardado, preguntamos al backend quién es
  useEffect(() => {
    if (!leerToken()) return;

    api
      .get('/auth/me')
      .then((res) => setUsuario(res.data.usuario))
      .catch(() => guardarToken(null))
      .finally(() => setComprobando(false));
  }, []);

  // Envía credenciales; si son correctas guarda el token y el usuario.
  // Si fallan, lanza el error para que la pantalla de login lo muestre.
  const login = useCallback(async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    guardarToken(res.data.token);
    setUsuario(res.data.usuario);
    return res.data.usuario;
  }, []);

  const logout = useCallback(() => {
    guardarToken(null);
    setUsuario(null);
  }, []);

  const valor = useMemo(
    () => ({ usuario, comprobando, login, logout, esAdmin: usuario?.rol === 'admin' }),
    [usuario, comprobando, login, logout]
  );

  return <AuthContext.Provider value={valor}>{children}</AuthContext.Provider>;
}
