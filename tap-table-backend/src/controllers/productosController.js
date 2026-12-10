import pool from '../config/db.js';

// GET /api/productos
// Carta activa: lo que el camarero puede añadir a una comanda.
export const getProductos = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        p.id,
        p.nombre,
        p.precio,
        c.nombre AS categoria,
        p.activo
      FROM productos p
      INNER JOIN categorias c ON p.categoria_id = c.id
      WHERE p.activo = TRUE
      ORDER BY c.nombre ASC, p.nombre ASC
    `);

    res.json({
      ok: true,
      productos: rows,
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: 'Error al obtener los productos',
      error: error.message,
    });
  }
};

// GET /api/productos/admin  (solo admin)
// Carta completa, incluidos los productos retirados, para el panel de gestión.
export const getProductosAdmin = async (req, res) => {
  try {
    const [rows] = await pool.query(`
      SELECT
        p.id,
        p.nombre,
        p.precio,
        p.categoria_id,
        c.nombre AS categoria,
        p.activo
      FROM productos p
      INNER JOIN categorias c ON p.categoria_id = c.id
      ORDER BY c.nombre ASC, p.nombre ASC
    `);

    res.json({ ok: true, productos: rows });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: 'Error al obtener la carta',
      error: error.message,
    });
  }
};

// Valida los campos que llegan al crear o editar un producto.
// Devuelve { datos } con los valores limpios o { error } con el motivo.
// "parcial" permite editar solo algunos campos (PATCH).
export const validarProducto = (body = {}, parcial = false) => {
  const datos = {};

  if (body.nombre !== undefined || !parcial) {
    const nombre = String(body.nombre ?? '').trim();
    if (!nombre) return { error: 'El nombre es obligatorio' };
    if (nombre.length > 100) return { error: 'El nombre no puede pasar de 100 caracteres' };
    datos.nombre = nombre;
  }

  if (body.precio !== undefined || !parcial) {
    const precio = Number(body.precio);
    if (!Number.isFinite(precio) || precio <= 0) {
      return { error: 'El precio debe ser un número mayor que 0' };
    }
    if (precio > 9999) return { error: 'El precio es demasiado alto' };
    // Redondeo a céntimos para no guardar cosas como 3.4999999
    datos.precio = Math.round(precio * 100) / 100;
  }

  if (body.categoriaId !== undefined || !parcial) {
    const categoriaId = Number(body.categoriaId);
    if (!Number.isInteger(categoriaId) || categoriaId <= 0) {
      return { error: 'Elige una categoría válida' };
    }
    datos.categoria_id = categoriaId;
  }

  if (body.activo !== undefined) {
    if (typeof body.activo !== 'boolean') return { error: 'activo debe ser true o false' };
    datos.activo = body.activo;
  }

  if (parcial && Object.keys(datos).length === 0) {
    return { error: 'No hay ningún cambio que guardar' };
  }

  return { datos };
};

// Comprueba que la categoría existe antes de guardar
const existeCategoria = async (categoriaId) => {
  const [rows] = await pool.query('SELECT id FROM categorias WHERE id = ? LIMIT 1', [categoriaId]);
  return rows.length > 0;
};

// POST /api/productos  (solo admin)
// Crea un producto nuevo en la carta.
export const crearProducto = async (req, res) => {
  const { datos, error } = validarProducto(req.body);
  if (error) return res.status(400).json({ ok: false, message: error });

  try {
    if (!(await existeCategoria(datos.categoria_id))) {
      return res.status(400).json({ ok: false, message: 'La categoría no existe' });
    }

    const [result] = await pool.query(
      `
      INSERT INTO productos (nombre, precio, categoria_id, activo)
      VALUES (?, ?, ?, ?)
      `,
      [datos.nombre, datos.precio, datos.categoria_id, datos.activo ?? true]
    );

    res.status(201).json({
      ok: true,
      message: 'Producto creado',
      producto: { id: result.insertId, ...datos, activo: datos.activo ?? true },
    });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: 'Error al crear el producto',
      error: error.message,
    });
  }
};

// PATCH /api/productos/:id  (solo admin)
// Cambia nombre, precio, categoría o si está activo.
// El precio nuevo no afecta a comandas ya abiertas: cada línea guarda su precio.
export const actualizarProducto = async (req, res) => {
  const id = Number(req.params.id);
  if (!Number.isInteger(id) || id <= 0) {
    return res.status(400).json({ ok: false, message: 'Id de producto no válido' });
  }

  const { datos, error } = validarProducto(req.body, true);
  if (error) return res.status(400).json({ ok: false, message: error });

  try {
    if (datos.categoria_id && !(await existeCategoria(datos.categoria_id))) {
      return res.status(400).json({ ok: false, message: 'La categoría no existe' });
    }

    // Monta el SET solo con los campos recibidos (nombres de columna fijos,
    // nunca sacados del body, así que no hay riesgo de inyección)
    const columnas = Object.keys(datos);
    const set = columnas.map((col) => `${col} = ?`).join(', ');
    const valores = columnas.map((col) => datos[col]);

    const [result] = await pool.query(`UPDATE productos SET ${set} WHERE id = ?`, [
      ...valores,
      id,
    ]);

    if (result.affectedRows === 0) {
      return res.status(404).json({ ok: false, message: 'Producto no encontrado' });
    }

    res.json({ ok: true, message: 'Producto actualizado' });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: 'Error al actualizar el producto',
      error: error.message,
    });
  }
};
