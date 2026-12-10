# TapAndTable

[![CI](https://github.com/SrMartiinii/TapAndTable/actions/workflows/ci.yml/badge.svg)](https://github.com/SrMartiinii/TapAndTable/actions/workflows/ci.yml)

TPV (Terminal Punto de Venta) para restaurantes. Gestiona mesas, comandas y carta desde una interfaz web, con visión en tiempo real de qué mesas están libres, ocupadas y cuánto llevan facturado.

![Resumen del servicio](docs/capturas/02-resumen.jpg)

## El problema

En un restaurante pequeño, la toma de comandas en papel o a voces entre sala y cocina genera errores frecuentes: platos que se pierden, mesas que se cobran mal, y ninguna visión centralizada de qué mesas están libres, ocupadas o cuánto llevan de cuenta en un momento dado.

## La propuesta

TapAndTable centraliza ese flujo en una sola interfaz:

- **Sala**: el camarero ve de un vistazo el estado de todas las mesas, abre una comanda y añade productos de la carta. El total se recalcula en el backend en cada cambio.
- **Cobro**: al cobrar, la comanda se cierra, la mesa queda libre y la venta suma en el resumen del día.
- **Carta**: el administrador da de alta productos, cambia precios y retira o reactiva productos sin borrarlos.
- **Accesos**: login real con dos roles. El camarero trabaja la sala; el admin, además, gestiona la carta.

## Capturas

| Acceso con cuentas de demo | Estado de mesas |
| --- | --- |
| ![Login](docs/capturas/01-login.jpg) | ![Mesas](docs/capturas/03-mesas.jpg) |
| **Comanda de una mesa** | **Gestión de carta (admin)** |
| ![Comanda](docs/capturas/04-comanda.jpg) | ![Carta](docs/capturas/05-carta.jpg) |

## Arquitectura

```
TapAndTable/
├── tap-table-backend    API REST · Express 5 + MySQL (mysql2) + JWT
│   ├── db/              schema.sql, seed.sql y reset.js
│   ├── src/             app, rutas, controladores y middleware de auth
│   └── tests/           tests de integración contra MySQL real
└── tap-table-frontend   React 19 + Vite + React Router
```

Decisiones que merece la pena contar:

- **Transacciones en las comandas.** Abrir una mesa crea la comanda y marca la mesa como ocupada en la misma transacción. Al añadir o quitar productos, la fila de la comanda se bloquea (`SELECT … FOR UPDATE`) para que dos camareros no descuadren el total a la vez.
- **Una comanda cobrada no se toca.** La API rechaza cualquier cambio sobre una comanda cerrada.
- **El precio se guarda en cada línea.** Cambiar el precio de la carta no altera las comandas abiertas ni los tickets pasados.
- **Productos retirados, no borrados.** Así las comandas antiguas siguen apuntando a un producto existente.
- **Contraseñas con bcrypt y sesiones con JWT.** El login da el mismo mensaje si falla el email o la contraseña, para no revelar qué usuarios existen.

## Stack

| Capa | Tecnología |
| --- | --- |
| API REST | Express 5 |
| Base de datos | MySQL 8 (mysql2) |
| Autenticación | bcryptjs + jsonwebtoken, roles `camarero` / `admin` |
| Tests | node:test + supertest, contra MySQL real |
| CI | GitHub Actions (tests de API + lint y build del frontend) |
| Frontend | React 19 + Vite + React Router 7 + Axios |

## Puesta en marcha en local

Requisitos: Node.js 20+ y MySQL 8 (o Docker).

### 1. Base de datos

Con Docker, desde la raíz del repo:

```bash
docker compose up -d
```

Crea la base `taptable_db` con el esquema y los datos de demo (usuario `taptable` / contraseña `taptable`).

Sin Docker, con tu propio MySQL: crea un usuario, rellena el `.env` del paso 2 y ejecuta `npm run db:reset` en el backend.

### 2. Backend

```bash
cd tap-table-backend
npm install
cp .env.example .env     # rellena DB_* y JWT_SECRET
npm run db:reset         # opcional: deja la base con los datos de demo
npm run dev
```

La API queda en `http://localhost:3001`. Comprueba que conecta con `GET /api/health`.

### 3. Frontend

```bash
cd tap-table-frontend
npm install
npm run dev
```

Abre `http://localhost:5173`. Si el backend no está en `localhost:3001`, define `VITE_API_URL` (ver `.env.example`).

### Cuentas de demo

| Rol | Email | Contraseña |
| --- | --- | --- |
| Admin | `admin@tapandtable.dev` | `demo1234` |
| Camarero | `camarero@tapandtable.dev` | `demo1234` |

En la pantalla de login hay botones que rellenan estas cuentas.

## Tests

```bash
cd tap-table-backend
npm test
```

28 tests de integración que levantan la API contra una base de datos de pruebas (`taptable_test`), la reinician con el esquema y los datos de demo y comprueban, entre otras cosas:

- login correcto, contraseña mala, email inexistente y rutas protegidas sin token o con token manipulado;
- el flujo de sala completo (abrir mesa, añadir, restar, cobrar) y que una comanda cobrada no se pueda modificar;
- que el camarero no pueda gestionar la carta y que cambiar un precio no altere las comandas abiertas.

En GitHub Actions se ejecutan en cada push con un MySQL 8.4 de servicio.

## API

Todas las rutas salvo `/api/health` y `/api/auth/login` requieren `Authorization: Bearer <token>`.

| Método | Ruta | Quién | Qué hace |
| --- | --- | --- | --- |
| POST | `/api/auth/login` | público | Devuelve token y usuario |
| GET | `/api/auth/me` | sesión | Usuario de la sesión actual |
| GET | `/api/mesas` | sesión | Mesas con su estado y total abierto |
| GET | `/api/comandas/mesa/:mesaId` | sesión | Comanda abierta de la mesa (la crea si no hay) |
| POST | `/api/comandas/:id/productos` | sesión | Añade un producto `{ productoId }` |
| PATCH | `/api/comandas/:id/productos/:productoId/restar` | sesión | Resta una unidad |
| DELETE | `/api/comandas/:id/productos/:productoId` | sesión | Quita la línea entera |
| PATCH | `/api/comandas/:id/cobrar` | sesión | Cierra la comanda y libera la mesa |
| GET | `/api/dashboard` | sesión | Resumen del servicio y ventas del día |
| GET | `/api/productos` | sesión | Carta activa |
| GET | `/api/productos/admin` | admin | Carta completa, incluidos retirados |
| POST | `/api/productos` | admin | Crea producto `{ nombre, precio, categoriaId }` |
| PATCH | `/api/productos/:id` | admin | Cambia nombre, precio, categoría o `activo` |
| GET | `/api/categorias` | sesión | Categorías de la carta |

## Limitaciones conocidas

- No hay pasarela de pago ni facturación: "cobrar" cierra la cuenta, no procesa el pago.
- Los estados de mesa `servida` y `pendiente` existen en el modelo, pero la interfaz todavía no permite marcarlos.
- No hay gestión de usuarios desde la interfaz: las cuentas se crean en la base de datos.

## Contexto del autor

Proyecto personal para practicar desarrollo full stack con un caso de uso real de hostelería: backend transaccional en Express/MySQL, con autenticación por roles y tests de integración, y frontend en React consumiendo esa API.

## Licencia

MIT
