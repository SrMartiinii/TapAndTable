import express from 'express';
import cors from 'cors';
import pool from './config/db.js';
import { requireAuth } from './middleware/auth.js';
import authRoutes from './routes/authRoutes.js';
import mesasRoutes from './routes/mesasRoutes.js';
import productosRoutes from './routes/productosRoutes.js';
import categoriasRoutes from './routes/categoriasRoutes.js';
import comandasRoutes from './routes/comandasRoutes.js';
import dashboardRoutes from './routes/dashboardRoutes.js';

// Construye la aplicación Express sin arrancar el servidor.
// Separarlo de server.js permite que los tests usen la app directamente.
const app = express();

// CORS_ORIGIN limita qué frontend puede llamar a la API en producción.
// Sin definir, se acepta cualquier origen (cómodo en local).
app.use(cors({ origin: process.env.CORS_ORIGIN || true }));
app.use(express.json());

// Rutas públicas: estado del servicio y login
app.get('/', (req, res) => {
  res.json({ message: 'Backend de Tap&Table funcionando correctamente' });
});

app.get('/api/health', async (req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, db: 'ok' });
  } catch (error) {
    res.status(503).json({ ok: false, db: 'error' });
  }
});

app.use('/api/auth', authRoutes);

// A partir de aquí todo exige sesión iniciada (token JWT válido)
app.use('/api/mesas', requireAuth, mesasRoutes);
app.use('/api/productos', requireAuth, productosRoutes);
app.use('/api/categorias', requireAuth, categoriasRoutes);
app.use('/api/comandas', requireAuth, comandasRoutes);
app.use('/api/dashboard', requireAuth, dashboardRoutes);

// Cualquier ruta que no exista devuelve 404 en JSON, no la página de Express
app.use((req, res) => {
  res.status(404).json({ ok: false, message: 'Ruta no encontrada' });
});

export default app;
