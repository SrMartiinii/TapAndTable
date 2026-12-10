import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request, app, pool, resetDatabase, loginComo } from './helpers.js';
import { validarProducto } from '../src/controllers/productosController.js';

// Validación de datos de producto (sin base de datos)
describe('validarProducto', () => {
  it('acepta un producto completo y redondea el precio a céntimos', () => {
    const { datos, error } = validarProducto({ nombre: ' Caña ', precio: '2.199', categoriaId: 1 });
    assert.equal(error, undefined);
    assert.deepEqual(datos, { nombre: 'Caña', precio: 2.2, categoria_id: 1 });
  });

  it('rechaza nombre vacío, precio no positivo y categoría inválida', () => {
    assert.ok(validarProducto({ nombre: '', precio: 2, categoriaId: 1 }).error);
    assert.ok(validarProducto({ nombre: 'X', precio: 0, categoriaId: 1 }).error);
    assert.ok(validarProducto({ nombre: 'X', precio: -3, categoriaId: 1 }).error);
    assert.ok(validarProducto({ nombre: 'X', precio: 'abc', categoriaId: 1 }).error);
    assert.ok(validarProducto({ nombre: 'X', precio: 2, categoriaId: 'uno' }).error);
  });

  it('en edición parcial solo valida lo que llega', () => {
    assert.deepEqual(validarProducto({ activo: false }, true).datos, { activo: false });
    assert.ok(validarProducto({}, true).error);
  });
});

// Gestión de la carta por API: permisos y efectos
describe('Carta (API)', () => {
  let tokenAdmin;
  let tokenCamarero;

  before(async () => {
    await resetDatabase();
    tokenAdmin = await loginComo('admin');
    tokenCamarero = await loginComo('camarero');
  });

  after(async () => {
    await pool.end();
  });

  it('el camarero no puede crear productos (403)', async () => {
    const res = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenCamarero}`)
      .send({ nombre: 'Vermut', precio: 3, categoriaId: 1 });

    assert.equal(res.status, 403);
  });

  it('el camarero no puede ver la carta completa de admin (403)', async () => {
    const res = await request(app)
      .get('/api/productos/admin')
      .set('Authorization', `Bearer ${tokenCamarero}`);

    assert.equal(res.status, 403);
  });

  it('el admin crea un producto y aparece en la carta activa', async () => {
    const res = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nombre: 'Vermut de grifo', precio: 3.2, categoriaId: 1 });

    assert.equal(res.status, 201);

    const carta = await request(app)
      .get('/api/productos')
      .set('Authorization', `Bearer ${tokenCamarero}`);
    assert.ok(carta.body.productos.some((p) => p.nombre === 'Vermut de grifo'));
  });

  it('no deja crear un producto en una categoría que no existe', async () => {
    const res = await request(app)
      .post('/api/productos')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ nombre: 'Fantasma', precio: 3, categoriaId: 999 });

    assert.equal(res.status, 400);
  });

  it('retirar un producto lo quita de la carta del camarero pero no del panel admin', async () => {
    const res = await request(app)
      .patch('/api/productos/1')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ activo: false });
    assert.equal(res.status, 200);

    const carta = await request(app)
      .get('/api/productos')
      .set('Authorization', `Bearer ${tokenCamarero}`);
    const admin = await request(app)
      .get('/api/productos/admin')
      .set('Authorization', `Bearer ${tokenAdmin}`);

    assert.ok(!carta.body.productos.some((p) => p.id === 1));
    assert.ok(admin.body.productos.some((p) => p.id === 1 && !p.activo));
  });

  it('cambiar el precio no altera las comandas ya abiertas', async () => {
    // La mesa 3 de la demo tiene bravas (id 6) a 5,50
    await request(app)
      .patch('/api/productos/6')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ precio: 6.5 });

    const [[linea]] = await pool.query(
      'SELECT precio_unitario FROM comanda_detalle WHERE comanda_id = 1 AND producto_id = 6'
    );
    assert.equal(Number(linea.precio_unitario), 5.5);
  });

  it('editar un producto que no existe devuelve 404', async () => {
    const res = await request(app)
      .patch('/api/productos/999')
      .set('Authorization', `Bearer ${tokenAdmin}`)
      .send({ precio: 4 });

    assert.equal(res.status, 404);
  });
});
