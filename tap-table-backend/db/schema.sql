-- =====================================================================
-- Tap&Table — esquema de la base de datos (MySQL 8)
-- Crea las tablas desde cero. Se puede ejecutar varias veces: borra
-- primero lo que exista, en orden inverso a las claves foráneas.
-- =====================================================================

SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS comanda_detalle;
DROP TABLE IF EXISTS comandas;
DROP TABLE IF EXISTS productos;
DROP TABLE IF EXISTS categorias;
DROP TABLE IF EXISTS mesas;
DROP TABLE IF EXISTS usuarios;
SET FOREIGN_KEY_CHECKS = 1;

-- Personal que entra al TPV. El rol decide qué puede hacer:
-- 'camarero' trabaja la sala, 'admin' además gestiona la carta.
CREATE TABLE usuarios (
  id            INT AUTO_INCREMENT PRIMARY KEY,
  nombre        VARCHAR(80)  NOT NULL,
  email         VARCHAR(120) NOT NULL UNIQUE,
  password_hash VARCHAR(100) NOT NULL,
  rol           ENUM('camarero', 'admin') NOT NULL DEFAULT 'camarero',
  creado_en     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
);

-- Mesas del local y su estado actual en sala.
CREATE TABLE mesas (
  id        INT AUTO_INCREMENT PRIMARY KEY,
  numero    INT NOT NULL UNIQUE,
  capacidad INT NOT NULL DEFAULT 4,
  estado    ENUM('libre', 'ocupada', 'servida', 'pendiente') NOT NULL DEFAULT 'libre'
);

-- Bloques de la carta (Bebidas, Entrantes, Principales...).
CREATE TABLE categorias (
  id     INT AUTO_INCREMENT PRIMARY KEY,
  nombre VARCHAR(60) NOT NULL UNIQUE
);

-- Productos de la carta. 'activo' permite retirarlos sin borrarlos,
-- para no romper comandas antiguas que los referencian.
CREATE TABLE productos (
  id           INT AUTO_INCREMENT PRIMARY KEY,
  nombre       VARCHAR(100) NOT NULL,
  precio       DECIMAL(8, 2) NOT NULL,
  categoria_id INT NOT NULL,
  activo       BOOLEAN NOT NULL DEFAULT TRUE,
  CONSTRAINT fk_productos_categoria FOREIGN KEY (categoria_id) REFERENCES categorias (id)
);

-- Una comanda por servicio de mesa. Solo puede haber una 'abierta' por mesa.
CREATE TABLE comandas (
  id             INT AUTO_INCREMENT PRIMARY KEY,
  mesa_id        INT NOT NULL,
  estado         ENUM('abierta', 'cobrada') NOT NULL DEFAULT 'abierta',
  total          DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  fecha_apertura TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fecha_cierre   TIMESTAMP NULL,
  CONSTRAINT fk_comandas_mesa FOREIGN KEY (mesa_id) REFERENCES mesas (id)
);

-- Líneas de cada comanda. Guardamos el precio del momento de la venta
-- (precio_unitario) para que cambiar la carta no altere tickets pasados.
CREATE TABLE comanda_detalle (
  id              INT AUTO_INCREMENT PRIMARY KEY,
  comanda_id      INT NOT NULL,
  producto_id     INT NOT NULL,
  cantidad        INT NOT NULL DEFAULT 1,
  precio_unitario DECIMAL(8, 2) NOT NULL,
  CONSTRAINT fk_detalle_comanda  FOREIGN KEY (comanda_id)  REFERENCES comandas (id) ON DELETE CASCADE,
  CONSTRAINT fk_detalle_producto FOREIGN KEY (producto_id) REFERENCES productos (id),
  CONSTRAINT uq_detalle_linea UNIQUE (comanda_id, producto_id)
);
