import express from 'express';
import {
  getProductos,
  getProductosAdmin,
  crearProducto,
  actualizarProducto,
} from '../controllers/productosController.js';
import { requireRole } from '../middleware/auth.js';

const router = express.Router();

// Cualquier usuario con sesión: la carta activa
router.get('/', getProductos);

// Solo admin: gestión de la carta
router.get('/admin', requireRole('admin'), getProductosAdmin);
router.post('/', requireRole('admin'), crearProducto);
router.patch('/:id', requireRole('admin'), actualizarProducto);

export default router;
