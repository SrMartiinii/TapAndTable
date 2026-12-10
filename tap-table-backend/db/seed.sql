-- =====================================================================
-- Tap&Table — datos de ejemplo para la demo
-- Usuarios de prueba (contraseña de los dos: demo1234):
--   admin@tapandtable.dev     -> rol admin (sala + gestión de carta)
--   camarero@tapandtable.dev  -> rol camarero (solo sala)
-- =====================================================================

INSERT INTO usuarios (nombre, email, password_hash, rol) VALUES
  ('Admin Demo',    'admin@tapandtable.dev',    '$2b$10$IKjsPtEpy1oft.zM7LIjce0UVueqUuFrYZc2YjfXA0JUtV0hA100S', 'admin'),
  ('Camarero Demo', 'camarero@tapandtable.dev', '$2b$10$IKjsPtEpy1oft.zM7LIjce0UVueqUuFrYZc2YjfXA0JUtV0hA100S', 'camarero');

-- Sala de 10 mesas de distintos tamaños
INSERT INTO mesas (numero, capacidad) VALUES
  (1, 2), (2, 2), (3, 4), (4, 4), (5, 4),
  (6, 4), (7, 6), (8, 6), (9, 8), (10, 2);

INSERT INTO categorias (nombre) VALUES
  ('Bebidas'), ('Entrantes'), ('Principales'), ('Postres');

-- Carta de un bar de tapas
INSERT INTO productos (nombre, precio, categoria_id) VALUES
  ('Caña',                 2.20, 1),
  ('Copa de vino tinto',   3.50, 1),
  ('Agua mineral',         1.80, 1),
  ('Refresco',             2.50, 1),
  ('Café con leche',       1.70, 1),
  ('Patatas bravas',       5.50, 2),
  ('Croquetas de jamón',   7.00, 2),
  ('Pan con tomate',       3.00, 2),
  ('Pimientos de Padrón',  6.50, 2),
  ('Hamburguesa de ternera', 12.50, 3),
  ('Pulpo a la gallega',   16.00, 3),
  ('Arroz negro',          14.50, 3),
  ('Tortilla de patatas',   9.00, 3),
  ('Crema catalana',        5.00, 4),
  ('Tarta de queso',        5.50, 4);

-- Un producto retirado, para ver en el panel admin cómo se reactiva
INSERT INTO productos (nombre, precio, categoria_id, activo) VALUES
  ('Gazpacho (temporada)', 5.00, 2, FALSE);

-- Servicio en curso: dos mesas ocupadas con pedido y una venta cobrada hoy,
-- para que el dashboard no salga vacío al abrir la demo.
INSERT INTO comandas (mesa_id, estado, total) VALUES (3, 'abierta', 0);
INSERT INTO comanda_detalle (comanda_id, producto_id, cantidad, precio_unitario) VALUES
  (1, 1, 2, 2.20), (1, 6, 1, 5.50), (1, 7, 1, 7.00), (1, 8, 1, 3.00), (1, 3, 3, 1.80);

INSERT INTO comandas (mesa_id, estado, total) VALUES (7, 'abierta', 0);
INSERT INTO comanda_detalle (comanda_id, producto_id, cantidad, precio_unitario) VALUES
  (2, 2, 2, 3.50), (2, 11, 1, 16.00), (2, 12, 1, 14.50), (2, 14, 1, 5.00), (2, 3, 1, 1.80);

UPDATE mesas SET estado = 'ocupada' WHERE id IN (3, 7);

INSERT INTO comandas (mesa_id, estado, total, fecha_cierre) VALUES (1, 'cobrada', 0, NOW());
INSERT INTO comanda_detalle (comanda_id, producto_id, cantidad, precio_unitario) VALUES
  (3, 1, 2, 2.20), (3, 13, 1, 9.00), (3, 15, 1, 5.50);

-- El total de cada comanda se calcula a partir de sus líneas,
-- igual que hace la API, para que nunca haya descuadres.
UPDATE comandas c
SET total = (
  SELECT COALESCE(SUM(cd.cantidad * cd.precio_unitario), 0)
  FROM comanda_detalle cd
  WHERE cd.comanda_id = c.id
);
