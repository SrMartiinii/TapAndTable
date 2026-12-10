import jwt from 'jsonwebtoken';

// Duración de la sesión: un turno de trabajo completo
export const TOKEN_EXPIRES_IN = '10h';

// Firma un token con los datos mínimos del usuario (nada sensible).
export const firmarToken = (usuario) =>
  jwt.sign(
    { id: usuario.id, nombre: usuario.nombre, rol: usuario.rol },
    process.env.JWT_SECRET,
    { expiresIn: TOKEN_EXPIRES_IN }
  );

// Exige una cabecera "Authorization: Bearer <token>" válida.
// Si es correcta, deja el usuario en req.usuario para los controladores.
export const requireAuth = (req, res, next) => {
  const cabecera = req.headers.authorization || '';
  const [tipo, token] = cabecera.split(' ');

  if (tipo !== 'Bearer' || !token) {
    return res.status(401).json({ ok: false, message: 'Debes iniciar sesión' });
  }

  try {
    const datos = jwt.verify(token, process.env.JWT_SECRET);
    req.usuario = { id: datos.id, nombre: datos.nombre, rol: datos.rol };
    next();
  } catch {
    // Token caducado, manipulado o firmado con otro secreto
    return res.status(401).json({ ok: false, message: 'Sesión no válida o caducada' });
  }
};

// Solo deja pasar a usuarios con alguno de los roles indicados.
// Se usa siempre después de requireAuth.
export const requireRole = (...roles) => (req, res, next) => {
  if (!req.usuario || !roles.includes(req.usuario.rol)) {
    return res.status(403).json({ ok: false, message: 'No tienes permiso para esta acción' });
  }
  next();
};
