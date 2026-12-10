import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import AppLayout from '../components/AppLayout';

// Envuelve las páginas privadas.
// - Sin sesión: manda al login.
// - Con "rol" indicado y sin ese rol: manda a mesas (la página común).
// - Con permiso: pinta la barra superior y la página que toque.
function ProtectedRoute({ rol }) {
  const { usuario, comprobando } = useAuth();

  if (comprobando) {
    return <main className="pantalla-carga">Comprobando sesión…</main>;
  }

  if (!usuario) return <Navigate to="/" replace />;
  if (rol && usuario.rol !== rol) return <Navigate to="/mesas" replace />;

  return (
    <AppLayout>
      <Outlet />
    </AppLayout>
  );
}

export default ProtectedRoute;
