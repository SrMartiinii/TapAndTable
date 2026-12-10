import { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/useAuth';
import { mensajeDeError } from '../services/api';

// Usuarios de la demo pública (los crea db/seed.sql)
const CUENTAS_DEMO = [
  { rol: 'Admin', email: 'admin@tapandtable.dev' },
  { rol: 'Camarero', email: 'camarero@tapandtable.dev' },
];
const PASSWORD_DEMO = 'demo1234';

function Login() {
  const navigate = useNavigate();
  const { usuario, login } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [error, setError] = useState('');

  // Si ya hay sesión, no tiene sentido enseñar el login
  if (usuario) return <Navigate to="/dashboard" replace />;

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError('');
    setEnviando(true);

    try {
      await login(email, password);
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo conectar con el servidor'));
    } finally {
      setEnviando(false);
    }
  };

  // Rellena el formulario con una cuenta de prueba
  const usarCuentaDemo = (emailDemo) => {
    setEmail(emailDemo);
    setPassword(PASSWORD_DEMO);
    setError('');
  };

  return (
    <main className="login-page">
      <section className="login-card">
        <div className="login-brand">
          <p className="brand-badge">TPV Hostelería</p>
          <h1>Tap&Table</h1>
          <p className="brand-text">
            Gestiona mesas, comandas y cobros desde una interfaz rápida,
            moderna y profesional.
          </p>

          <div className="demo-box">
            <p>Prueba la demo con una de estas cuentas:</p>
            <div className="demo-cuentas">
              {CUENTAS_DEMO.map((cuenta) => (
                <button
                  key={cuenta.email}
                  type="button"
                  className="demo-cuenta"
                  onClick={() => usarCuentaDemo(cuenta.email)}
                >
                  <strong>{cuenta.rol}</strong>
                  <span>{cuenta.email}</span>
                </button>
              ))}
            </div>
            <p className="demo-pass">
              Contraseña: <code>{PASSWORD_DEMO}</code>
            </p>
          </div>
        </div>

        <form className="login-form" onSubmit={handleSubmit}>
          <h2>Iniciar sesión</h2>

          <div className="form-group">
            <label htmlFor="email">Correo electrónico</label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              placeholder="empleado@tapandtable.dev"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="password">Contraseña</label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              placeholder="••••••••"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          {error ? (
            <p className="form-error" role="alert">
              {error}
            </p>
          ) : null}

          <button type="submit" className="login-button" disabled={enviando}>
            {enviando ? 'Entrando…' : 'Entrar al sistema'}
          </button>
        </form>
      </section>
    </main>
  );
}

export default Login;
