import dotenv from 'dotenv';

// Carga .env antes de importar la app, para que la conexión a MySQL
// y el secreto JWT ya tengan sus valores al inicializarse.
dotenv.config();

const { default: app } = await import('./app.js');

const PORT = process.env.PORT || 3001;

// Sin secreto propio, cualquiera podría firmar tokens válidos.
if (!process.env.JWT_SECRET) {
  console.error('Falta JWT_SECRET en el .env. Copia .env.example y define uno.');
  process.exit(1);
}

app.listen(PORT, () => {
  console.log(`Servidor backend corriendo en http://localhost:${PORT}`);
});
