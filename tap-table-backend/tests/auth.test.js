import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request, app, pool, resetDatabase, loginComo } from './helpers.js';

// Login, sesión y protección de rutas
describe('Autenticación', () => {
  before(async () => {
    await resetDatabase();
  });

  after(async () => {
    await pool.end();
  });

  it('inicia sesión con credenciales correctas y devuelve token y rol', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@tapandtable.dev', password: 'demo1234' });

    assert.equal(res.status, 200);
    assert.ok(res.body.token);
    assert.equal(res.body.usuario.rol, 'admin');
    // Nunca debe viajar el hash de la contraseña
    assert.equal(res.body.usuario.password_hash, undefined);
  });

  it('acepta el email en mayúsculas o con espacios', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: '  Camarero@TapAndTable.dev ', password: 'demo1234' });

    assert.equal(res.status, 200);
    assert.equal(res.body.usuario.rol, 'camarero');
  });

  it('rechaza una contraseña incorrecta con 401', async () => {
    const res = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@tapandtable.dev', password: 'mala' });

    assert.equal(res.status, 401);
  });

  it('da el mismo mensaje si el email no existe (no revela qué emails hay)', async () => {
    const malaPass = await request(app)
      .post('/api/auth/login')
      .send({ email: 'admin@tapandtable.dev', password: 'mala' });
    const noExiste = await request(app)
      .post('/api/auth/login')
      .send({ email: 'nadie@tapandtable.dev', password: 'mala' });

    assert.equal(noExiste.status, 401);
    assert.equal(noExiste.body.message, malaPass.body.message);
  });

  it('pide email y contraseña si faltan (400)', async () => {
    const res = await request(app).post('/api/auth/login').send({});
    assert.equal(res.status, 400);
  });

  it('devuelve el usuario de la sesión en /api/auth/me', async () => {
    const token = await loginComo('camarero');
    const res = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${token}`);

    assert.equal(res.status, 200);
    assert.equal(res.body.usuario.email, 'camarero@tapandtable.dev');
  });

  it('bloquea las rutas protegidas sin token (401)', async () => {
    for (const ruta of ['/api/mesas', '/api/productos', '/api/dashboard', '/api/auth/me']) {
      const res = await request(app).get(ruta);
      assert.equal(res.status, 401, `${ruta} debería pedir sesión`);
    }
  });

  it('rechaza un token manipulado (401)', async () => {
    const token = await loginComo('admin');
    const res = await request(app)
      .get('/api/mesas')
      .set('Authorization', `Bearer ${token}x`);

    assert.equal(res.status, 401);
  });

  it('responde 404 en JSON para rutas que no existen', async () => {
    const res = await request(app).get('/api/no-existe');
    assert.equal(res.status, 404);
    assert.equal(res.body.ok, false);
  });
});
