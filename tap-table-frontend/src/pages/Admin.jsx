import { useCallback, useEffect, useMemo, useState } from 'react';
import api, { mensajeDeError } from '../services/api';

// Formulario vacío para dar de alta un producto
const PRODUCTO_VACIO = { nombre: '', precio: '', categoriaId: '' };

const formatearPrecio = (valor) => `${Number(valor || 0).toFixed(2).replace('.', ',')} €`;

// Panel de carta (solo admin): alta de productos, cambio de precio
// y activar/retirar sin borrar (para no romper tickets antiguos).
function Admin() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');

  const [nuevo, setNuevo] = useState(PRODUCTO_VACIO);
  const [guardandoNuevo, setGuardandoNuevo] = useState(false);

  // Precio que se está editando en cada fila: { [productoId]: '3,50' }
  const [preciosEditados, setPreciosEditados] = useState({});
  const [ocupadoId, setOcupadoId] = useState(null);

  const cargar = useCallback(async () => {
    try {
      setError('');
      const [productosRes, categoriasRes] = await Promise.all([
        api.get('/productos/admin'),
        api.get('/categorias'),
      ]);
      setProductos(productosRes.data.productos || []);
      setCategorias(categoriasRes.data.categorias || []);
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo cargar la carta'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // Agrupa los productos por categoría para pintarlos en bloques
  const porCategoria = useMemo(() => {
    const grupos = {};
    for (const producto of productos) {
      (grupos[producto.categoria] ||= []).push(producto);
    }
    return Object.entries(grupos);
  }, [productos]);

  const activos = productos.filter((p) => p.activo).length;

  // Acepta "3,50" o "3.50" como precio
  const aNumero = (texto) => Number(String(texto).replace(',', '.'));

  const crearProducto = async (event) => {
    event.preventDefault();
    setGuardandoNuevo(true);
    setError('');
    setAviso('');

    try {
      await api.post('/productos', {
        nombre: nuevo.nombre,
        precio: aNumero(nuevo.precio),
        categoriaId: Number(nuevo.categoriaId),
      });
      setAviso(`"${nuevo.nombre.trim()}" añadido a la carta`);
      setNuevo(PRODUCTO_VACIO);
      await cargar();
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo crear el producto'));
    } finally {
      setGuardandoNuevo(false);
    }
  };

  // PATCH genérico para una fila (precio o activo)
  const actualizar = async (producto, cambios, textoAviso) => {
    setOcupadoId(producto.id);
    setError('');
    setAviso('');

    try {
      await api.patch(`/productos/${producto.id}`, cambios);
      setAviso(textoAviso);
      setPreciosEditados((prev) => {
        const copia = { ...prev };
        delete copia[producto.id];
        return copia;
      });
      await cargar();
    } catch (err) {
      setError(mensajeDeError(err, 'No se pudo guardar el cambio'));
    } finally {
      setOcupadoId(null);
    }
  };

  if (loading) {
    return (
      <main className="dashboard-page">
        <p className="dashboard-subtext">Cargando carta…</p>
      </main>
    );
  }

  return (
    <main className="dashboard-page">
      <section className="dashboard-hero">
        <div>
          <p className="section-badge">Gestión de carta</p>
          <h1>Carta</h1>
          <p className="dashboard-subtext">
            {activos} productos activos de {productos.length}. Los cambios de precio solo
            afectan a lo que se pida a partir de ahora: las comandas abiertas mantienen su precio.
          </p>
        </div>
      </section>

      {error ? <p className="aviso aviso-error" role="alert">{error}</p> : null}
      {aviso ? <p className="aviso aviso-ok" role="status">{aviso}</p> : null}

      <section className="dashboard-panel admin-nuevo">
        <div className="panel-header">
          <h3>Añadir producto</h3>
          <p>Aparece en la carta de sala en cuanto lo guardas</p>
        </div>

        <form className="admin-form" onSubmit={crearProducto}>
          <div className="form-group">
            <label htmlFor="nuevo-nombre">Nombre</label>
            <input
              id="nuevo-nombre"
              value={nuevo.nombre}
              onChange={(e) => setNuevo({ ...nuevo, nombre: e.target.value })}
              placeholder="Ej.: Vermut de grifo"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="nuevo-precio">Precio (€)</label>
            <input
              id="nuevo-precio"
              inputMode="decimal"
              value={nuevo.precio}
              onChange={(e) => setNuevo({ ...nuevo, precio: e.target.value })}
              placeholder="3,20"
              required
            />
          </div>

          <div className="form-group">
            <label htmlFor="nuevo-categoria">Categoría</label>
            <select
              id="nuevo-categoria"
              value={nuevo.categoriaId}
              onChange={(e) => setNuevo({ ...nuevo, categoriaId: e.target.value })}
              required
            >
              <option value="">Elige…</option>
              {categorias.map((categoria) => (
                <option key={categoria.id} value={categoria.id}>
                  {categoria.nombre}
                </option>
              ))}
            </select>
          </div>

          <button type="submit" className="primary-action" disabled={guardandoNuevo}>
            {guardandoNuevo ? 'Guardando…' : 'Añadir'}
          </button>
        </form>
      </section>

      {porCategoria.map(([categoria, lista]) => (
        <section key={categoria} className="dashboard-panel admin-bloque">
          <div className="panel-header">
            <h3>{categoria}</h3>
          </div>

          <ul className="admin-lista">
            {lista.map((producto) => {
              const editando = preciosEditados[producto.id];
              const cambiado =
                editando !== undefined && aNumero(editando) !== Number(producto.precio);

              return (
                <li key={producto.id} className={producto.activo ? '' : 'retirado'}>
                  <span className="admin-nombre">
                    {producto.nombre}
                    {!producto.activo ? <em> · retirado</em> : null}
                  </span>

                  <label className="admin-precio">
                    <span className="visually-hidden">Precio de {producto.nombre}</span>
                    <input
                      inputMode="decimal"
                      value={editando ?? String(Number(producto.precio).toFixed(2)).replace('.', ',')}
                      onChange={(e) =>
                        setPreciosEditados({ ...preciosEditados, [producto.id]: e.target.value })
                      }
                    />
                    <span>€</span>
                  </label>

                  <div className="admin-acciones">
                    {cambiado ? (
                      <button
                        type="button"
                        className="primary-action"
                        disabled={ocupadoId === producto.id}
                        onClick={() =>
                          actualizar(
                            producto,
                            { precio: aNumero(editando) },
                            `${producto.nombre}: ${formatearPrecio(aNumero(editando))}`
                          )
                        }
                      >
                        Guardar precio
                      </button>
                    ) : null}

                    <button
                      type="button"
                      className="secondary-action"
                      disabled={ocupadoId === producto.id}
                      onClick={() =>
                        actualizar(
                          producto,
                          { activo: !producto.activo },
                          producto.activo
                            ? `${producto.nombre} retirado de la carta`
                            : `${producto.nombre} vuelve a la carta`
                        )
                      }
                    >
                      {producto.activo ? 'Retirar' : 'Reactivar'}
                    </button>
                  </div>
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </main>
  );
}

export default Admin;
