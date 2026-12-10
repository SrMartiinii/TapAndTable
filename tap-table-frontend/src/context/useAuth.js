import { useContext } from 'react';
import { AuthContext } from './sesion';

// Hook para leer la sesión desde cualquier componente:
// const { usuario, esAdmin, login, logout } = useAuth();
export function useAuth() {
  const contexto = useContext(AuthContext);
  if (!contexto) throw new Error('useAuth debe usarse dentro de <AuthProvider>');
  return contexto;
}
