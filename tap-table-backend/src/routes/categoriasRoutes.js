import express from 'express';
import pool from '../config/db.js';

const router = express.Router();

// GET /api/categorias
// Lista de categorías para el desplegable del panel de carta.
router.get('/', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT id, nombre FROM categorias ORDER BY nombre ASC');
    res.json({ ok: true, categorias: rows });
  } catch (error) {
    res.status(500).json({
      ok: false,
      message: 'Error al obtener las categorías',
      error: error.message,
    });
  }
});

export default router;
