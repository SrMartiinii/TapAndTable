// Utilidades comunes de los tests.
// Los tests trabajan contra un MySQL real (local o el servicio de GitHub Actions)
// en una base de datos aparte, para no tocar la de desarrollo.

// Valores por defecto si no vienen del entorno. Se fijan ANTES de importar
// la app, porque la conexión a MySQL lee estas variables al cargarse.
process.env.DB_HOST ??= '127.0.0.1';
process.env.DB_PORT ??= '3306';
process.env.DB_USER ??= 'root';
process.env.DB_PASSWORD ??= '';
process.env.DB_NAME ??= 'taptable_test';
process.env.JWT_SECRET ??= 'secreto-solo-para-tests';

const { default: request } = await import('supertest');
const { default: app } = await import('../src/app.js');
const { default: pool } = await import('../src/config/db.js');
const { resetDatabase } = await import('../db/reset.js');

export { request, app, pool, resetDatabase };

// Hace login con un usuario de la demo y devuelve su token
export const loginComo = async (rol = 'admin') => {
  const res = await request(app)
    .post('/api/auth/login')
    .send({ email: `${rol}@tapandtable.dev`, password: 'demo1234' });
  return res.body.token;
};
