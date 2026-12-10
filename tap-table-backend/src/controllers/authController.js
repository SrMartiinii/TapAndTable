import bcrypt from 'bcryptjs';
import pool from '../config/db.js';
import { firmarToken } from '../middleware/auth.js';

// POST /api/auth/login
// Comprueba email y contraseña y devuelve un token JWT + datos del usuario.
export const login = async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');

  if (!email || !password) {
    return res.status(400).json({ ok: false, message: 'Introduce email y contraseña' });
  }

  try {
    const [rows] = await pool.query(
      `
      SELECT id, nombre, email, password_hash, rol
      FROM usuarios
      WHERE email = ?
      LIMIT 1
      `,
      [email]
    );

    const usuario = rows[0];

    // Mismo mensaje si falla el email o la contraseña: así no se puede
    // averiguar qué emails existen probando el formulario.
    const passwordCorrecta = usuario
      ? await bcrypt.compare(password, usuario.password_hash)
      : false;

    if (!passwordCorrecta) {
      return res.status(401).json({ ok: false, message: 'Email o contraseña incorrectos' });
    }

    res.json({
      ok: true,
      token: firmarToken(usuario),
      usuario: {
        id: usuario.id,
        nombre: usuario.nombre,
        email: usuario.email,
        rol: usuario.rol,
      },
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: 'Error al iniciar sesión' });
  }
};

// GET /api/auth/me
// Devuelve el usuario de la sesión actual (lo usa el frontend al recargar).
export const me = async (req, res) => {
  try {
    const [rows] = await pool.query(
      'SELECT id, nombre, email, rol FROM usuarios WHERE id = ? LIMIT 1',
      [req.usuario.id]
    );

    if (rows.length === 0) {
      return res.status(401).json({ ok: false, message: 'El usuario ya no existe' });
    }

    res.json({ ok: true, usuario: rows[0] });
  } catch (error) {
    console.error(error);
    res.status(500).json({ ok: false, message: 'Error al obtener el usuario' });
  }
};
