import { Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Mesas from './pages/Mesas';
import Comanda from './pages/Comanda';
import Admin from './pages/Admin';
import ProtectedRoute from './routes/ProtectedRoute';

// Mapa de rutas de la app.
// El login es público; el resto exige sesión, y /admin además rol admin.
function App() {
  return (
    <Routes>
      <Route path="/" element={<Login />} />

      <Route element={<ProtectedRoute />}>
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/mesas" element={<Mesas />} />
        <Route path="/comanda/:id" element={<Comanda />} />
      </Route>

      <Route element={<ProtectedRoute rol="admin" />}>
        <Route path="/admin" element={<Admin />} />
      </Route>

      {/* Cualquier otra dirección vuelve al inicio */}
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
