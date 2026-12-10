import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';

// Barra superior común a todas las páginas privadas:
// marca, navegación (Carta solo para admin), usuario y botón de salir.
function AppLayout({ children }) {
  const { usuario, esAdmin, logout } = useAuth();
  const navigate = useNavigate();

  const salir = () => {
    logout();
    navigate('/', { replace: true });
  };

  return (
    <div className="app-shell">
      <header className="app-topbar">
        <span className="app-brand">Tap&amp;Table</span>

        <nav className="app-nav">
          <NavLink to="/dashboard">Resumen</NavLink>
          <NavLink to="/mesas">Mesas</NavLink>
          {esAdmin ? <NavLink to="/admin">Carta</NavLink> : null}
        </nav>

        <div className="app-user">
          <span>
            {usuario.nombre} · <em>{usuario.rol}</em>
          </span>
          <button type="button" className="app-logout" onClick={salir}>
            Salir
          </button>
        </div>
      </header>

      {children}
    </div>
  );
}

export default AppLayout;
