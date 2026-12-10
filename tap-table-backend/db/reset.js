import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

const carpeta = path.dirname(fileURLToPath(import.meta.url));

// Borra y vuelve a crear la base de datos con schema.sql + seed.sql.
// Lo usan los tests antes de cada bloque y "npm run db:reset" en local.
export const resetDatabase = async ({ withSeed = true } = {}) => {
  const nombreBD = process.env.DB_NAME;
  if (!nombreBD) throw new Error('Falta DB_NAME en el entorno');

  // Conexión sin base de datos elegida, para poder crearla si no existe.
  // multipleStatements permite ejecutar el .sql entero de una vez.
  const conexion = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 3306),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    multipleStatements: true,
  });

  try {
    await conexion.query(`CREATE DATABASE IF NOT EXISTS \`${nombreBD}\``);
    await conexion.query(`USE \`${nombreBD}\``);
    await conexion.query(await readFile(path.join(carpeta, 'schema.sql'), 'utf8'));
    if (withSeed) {
      await conexion.query(await readFile(path.join(carpeta, 'seed.sql'), 'utf8'));
    }
  } finally {
    await conexion.end();
  }
};

// Ejecutado directamente ("node db/reset.js"): resetea usando el .env
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  dotenv.config();
  resetDatabase()
    .then(() => console.log(`Base de datos "${process.env.DB_NAME}" lista con datos de ejemplo.`))
    .catch((error) => {
      console.error('No se pudo resetear la base de datos:', error.message);
      process.exit(1);
    });
}
