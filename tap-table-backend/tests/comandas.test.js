import { describe, it, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { request, app, pool, resetDatabase, loginComo } from './helpers.js';

// Flujo completo de sala: abrir mesa, pedir, restar, cobrar
describe('Comandas', () => {
  let token;
  // Atajo para llamar a la API con la sesión del camarero
  const api = (metodo, ruta) =>
    request(app)[metodo](ruta).set('Authorization', `Bearer ${token}`);

  before(async () => {
    await resetDatabase();
    token = await loginComo('camarero');
  });

  after(async () => {
    await pool.end();
  });

  let comandaId;

  it('al abrir una mesa libre crea la comanda y la marca como ocupada', async () => {
    const res = await api('get', '/api/comandas/mesa/2');

    assert.equal(res.status, 200);
    assert.equal(res.body.comanda.estado, 'abierta');
    assert.deepEqual(res.body.detalle, []);
    comandaId = res.body.comanda.id;

    const [[mesa]] = await pool.query('SELECT estado FROM mesas WHERE id = 2');
    assert.equal(mesa.estado, 'ocupada');
  });

  it('si la mesa ya tiene comanda abierta, devuelve esa y no crea otra', async () => {
    const res = await api('get', '/api/comandas/mesa/2');
    assert.equal(res.body.comanda.id, comandaId);
  });

  it('añadir productos recalcula el total', async () => {
    // 2 cañas (2,20) + 1 bravas (5,50) = 9,90
    await api('post', `/api/comandas/${comandaId}/productos`).send({ productoId: 1 });
    await api('post', `/api/comandas/${comandaId}/productos`).send({ productoId: 1 });
    const res = await api('post', `/api/comandas/${comandaId}/productos`).send({ productoId: 6 });

    assert.equal(res.status, 200);
    assert.equal(Number(res.body.total), 9.9);
  });

  it('restar baja la cantidad y el total', async () => {
    const res = await api('patch', `/api/comandas/${comandaId}/productos/1/restar`);
    assert.equal(Number(res.body.total), 7.7);
  });

  it('no deja añadir un producto retirado de la carta', async () => {
    // El Gazpacho de la demo está inactivo
    const [[gazpacho]] = await pool.query("SELECT id FROM productos WHERE activo = FALSE LIMIT 1");
    const res = await api('post', `/api/comandas/${comandaId}/productos`).send({
      productoId: gazpacho.id,
    });
    assert.equal(res.status, 400);
  });

  it('cobrar cierra la comanda y libera la mesa', async () => {
    const res = await api('patch', `/api/comandas/${comandaId}/cobrar`);
    assert.equal(res.status, 200);

    const [[mesa]] = await pool.query('SELECT estado FROM mesas WHERE id = 2');
    const [[comanda]] = await pool.query('SELECT estado, fecha_cierre FROM comandas WHERE id = ?', [
      comandaId,
    ]);
    assert.equal(mesa.estado, 'libre');
    assert.equal(comanda.estado, 'cobrada');
    assert.ok(comanda.fecha_cierre);
  });

  it('una comanda cobrada ya no se puede modificar', async () => {
    const añadir = await api('post', `/api/comandas/${comandaId}/productos`).send({ productoId: 1 });
    const restar = await api('patch', `/api/comandas/${comandaId}/productos/6/restar`);
    const cobrarOtraVez = await api('patch', `/api/comandas/${comandaId}/cobrar`);

    assert.equal(añadir.status, 400);
    assert.equal(restar.status, 400);
    assert.equal(cobrarOtraVez.status, 400);
  });

  it('abrir una mesa que no existe devuelve 404', async () => {
    const res = await api('get', '/api/comandas/mesa/999');
    assert.equal(res.status, 404);
  });

  it('las ventas cobradas suman en el dashboard', async () => {
    const res = await api('get', '/api/dashboard');
    // 18,90 de la venta de ejemplo + 7,70 de esta comanda
    assert.equal(res.body.resumen.ventasDia, 26.6);
  });
});
