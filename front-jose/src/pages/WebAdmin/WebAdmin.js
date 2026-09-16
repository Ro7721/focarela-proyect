import React, { useEffect, useState } from 'react';
import './WebAdmin.css';
import {
  listarProductos,
  crearProducto,
  actualizarProducto,
  eliminarProducto
} from '../../api/producto/apiproducto';
import {
  listarCategorias,
  crearCategoria
} from '../../api/categoriap/apicategoriap';

const IMAGEN_FALLBACK = 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80';

const CATEGORIAS_DEFAULT = [
  { nombre: 'Pizzas', descripcion: 'Pizzas clásicas y especiales' },
  { nombre: 'Especiales', descripcion: 'Pizzas gourmet y de la casa' },
  { nombre: 'Calzones', descripcion: 'Calzones rellenos al horno' },
  { nombre: 'Bebidas', descripcion: 'Gaseosas y bebidas frías' },
];

function WebAdmin() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Estado del Modal de Formulario
  const [modalAbierto, setModalAbierto] = useState(false);
  const [editandoProducto, setEditandoProducto] = useState(null);
  const [guardando, setGuardando] = useState(false);

  // Campos del formulario
  const [formNombre, setFormNombre] = useState('');
  const [formIdCategoria, setFormIdCategoria] = useState('');
  const [formPrecio, setFormPrecio] = useState('');
  const [formDescripcion, setFormDescripcion] = useState('');
  const [formImagen, setFormImagen] = useState('');
  const [formEstado, setFormEstado] = useState(true);

  // Información del local
  const [direccion, setDireccion] = useState(localStorage.getItem('focarela_direccion') || 'Av. Perú 123, Abancay');
  const [telefono, setTelefono] = useState(localStorage.getItem('focarela_telefono') || '083-321456');
  const [whatsapp, setWhatsapp] = useState(localStorage.getItem('focarela_whatsapp') || '983123456');
  const [horario, setHorario] = useState(localStorage.getItem('focarela_horario') || '11:00 - 22:00');

  const cargarDatos = async () => {
    setCargando(true);
    try {
      let [prodsData, catsData] = await Promise.all([
        listarProductos().catch(() => []),
        listarCategorias().catch(() => []),
      ]);

      if (!Array.isArray(catsData) || catsData.length === 0) {
        for (const cat of CATEGORIAS_DEFAULT) {
          try {
            await crearCategoria(cat);
          } catch (e) {
            console.error('Error creando categoría inicial:', e);
          }
        }
        catsData = await listarCategorias().catch(() => []);
      }

      setCategorias(Array.isArray(catsData) ? catsData : []);
      setProductos(Array.isArray(prodsData) ? prodsData : []);

      if (Array.isArray(catsData) && catsData.length > 0 && !formIdCategoria) {
        setFormIdCategoria(catsData[0].idCategoria);
      }
    } catch (err) {
      console.error('Error cargando catálogo:', err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const abrirModalNuevo = () => {
    setEditandoProducto(null);
    setFormNombre('');
    setFormIdCategoria(categorias[0]?.idCategoria || '');
    setFormPrecio('32.00');
    setFormDescripcion('');
    setFormImagen('');
    setFormEstado(true);
    setModalAbierto(true);
  };

  const abrirModalEditar = (p) => {
    setEditandoProducto(p);
    setFormNombre(p.nombre || '');
    setFormIdCategoria(p.categoria?.idCategoria || (categorias[0] && categorias[0].idCategoria) || '');
    setFormPrecio(String(p.precio || ''));
    setFormDescripcion(p.descripcion || '');
    setFormImagen(p.imagen || '');
    setFormEstado(Boolean(p.estado));
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
    setEditandoProducto(null);
  };

  const handleSeleccionarImagen = (event) => {
    const archivo = event.target.files?.[0];
    if (!archivo) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) {
      alert('Selecciona una imagen JPG, PNG o WEBP.');
      event.target.value = '';
      return;
    }
    if (archivo.size > 5 * 1024 * 1024) {
      alert('La imagen no debe pesar más de 5 MB.');
      event.target.value = '';
      return;
    }
    const lector = new FileReader();
    lector.onload = () => setFormImagen(String(lector.result));
    lector.onerror = () => alert('No se pudo leer la imagen seleccionada.');
    lector.readAsDataURL(archivo);
  };

  const handleGuardarProducto = async (e) => {
    e.preventDefault();
    if (!formNombre.trim()) {
      alert('Por favor escribe el nombre del producto.');
      return;
    }
    const precioNum = parseFloat(formPrecio);
    if (isNaN(precioNum) || precioNum <= 0) {
      alert('Por favor ingresa un precio válido en Soles.');
      return;
    }
    if (!formImagen) {
      alert('Selecciona una imagen para el producto.');
      return;
    }

    let catId = formIdCategoria;
    if (!catId && categorias.length > 0) {
      catId = categorias[0].idCategoria;
    }

    const payload = {
      idCategoria: catId,
      nombre: formNombre.trim(),
      descripcion: formDescripcion.trim(),
      precio: precioNum,
      imagen: formImagen,
      estado: formEstado,
    };

    setGuardando(true);
    try {
      if (editandoProducto && editandoProducto.idProducto) {
        await actualizarProducto(editandoProducto.idProducto, payload);
        alert(`Producto "${payload.nombre}" actualizado correctamente.`);
      } else {
        await crearProducto(payload);
        alert(`Producto "${payload.nombre}" agregado con éxito al catálogo.`);
      }
      cerrarModal();
      await cargarDatos();
    } catch (err) {
      alert('Error al guardar el producto: ' + err.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleCrearCategoriaRapida = async () => {
    const nombre = prompt('Nombre de la nueva categoría (ej: Pastas, Postres, Combos):');
    if (!nombre) return;
    try {
      const nueva = await crearCategoria({
        nombre: nombre.trim(),
        descripcion: `Categoría ${nombre.trim()}`
      });
      alert(`Categoría "${nombre}" creada.`);
      await cargarDatos();
      if (nueva?.idCategoria) {
        setFormIdCategoria(nueva.idCategoria);
      }
    } catch (e) {
      alert('Error al crear categoría: ' + e.message);
    }
  };

  const toggleDisponible = async (p) => {
    const nuevoEstado = !p.estado;
    try {
      await actualizarProducto(p.idProducto, {
        idCategoria: p.categoria?.idCategoria || (categorias[0] && categorias[0].idCategoria),
        nombre: p.nombre,
        descripcion: p.descripcion || '',
        precio: p.precio,
        imagen: p.imagen || '',
        estado: nuevoEstado,
      });
      cargarDatos();
    } catch (e) {
      alert('Error actualizando disponibilidad: ' + e.message);
    }
  };

  const handleEliminarProducto = async (idProducto, nombre) => {
    if (!window.confirm(`¿Deseas eliminar "${nombre || 'este producto'}" del catálogo?`)) return;
    try {
      await eliminarProducto(idProducto);
      alert('Producto eliminado.');
      cargarDatos();
    } catch (e) {
      alert('Error al eliminar producto: ' + e.message);
    }
  };

  const guardarInfo = () => {
    localStorage.setItem('focarela_direccion', direccion);
    localStorage.setItem('focarela_telefono', telefono);
    localStorage.setItem('focarela_whatsapp', whatsapp);
    localStorage.setItem('focarela_horario', horario);
    alert('Información guardada correctamente.');
  };

  return (
    <div className="webadmin-page">
      <div className="webadmin-header">
        <div>
          <h1>Catálogo Web</h1>
          <p className="webadmin-subtitulo">
            Gestiona los productos, pizzas y bebidas disponibles para los clientes en la tienda online.
          </p>
        </div>
      </div>

      {/* Tarjeta de Gestión de Productos */}
      <section className="webadmin-card">
        <div className="webadmin-top">
          <div>
            <h3>Productos en Catálogo</h3>
            <span className="total-badge">{productos.length} productos registrados</span>
          </div>
          <button className="agregar-producto-btn" onClick={abrirModalNuevo}>
            + Agregar Nuevo Producto
          </button>
        </div>

        {cargando ? (
          <div className="loading-state">
            <p>Cargando catálogo...</p>
          </div>
        ) : (
          <div className="table-responsive">
            <table className="productos-table">
              <thead>
                <tr>
                  <th>FOTO</th>
                  <th>PRODUCTO</th>
                  <th>CATEGORÍA</th>
                  <th>PRECIO</th>
                  <th>DESCRIPCIÓN</th>
                  <th>VISIBLE EN TIENDA</th>
                  <th>ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {productos.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="empty-table">
                      No hay productos registrados aún. Haz clic en <strong>+ Agregar Nuevo Producto</strong> para crear tu primera pizza o bebida.
                    </td>
                  </tr>
                ) : (
                  productos.map((p) => (
                    <tr key={p.idProducto}>
                      <td>
                        <img
                          src={p.imagen || IMAGEN_FALLBACK}
                          alt={p.nombre}
                          className="producto-thumb"
                          onError={(e) => {
                            e.currentTarget.src = IMAGEN_FALLBACK;
                          }}
                        />
                      </td>
                      <td className="producto-nombre-cell">
                        <strong>{p.nombre}</strong>
                      </td>
                      <td>
                        <span className="categoria-chip">
                          {p.categoria?.nombre || 'Pizzas'}
                        </span>
                      </td>
                      <td className="precio-cell">
                        S/ {Number(p.precio || 0).toFixed(2)}
                      </td>
                      <td className="descripcion-cell">
                        {p.descripcion || '-'}
                      </td>
                      <td>
                        <div
                          className={`toggle-switch ${p.estado ? 'on' : 'off'}`}
                          onClick={() => toggleDisponible(p)}
                          style={{ cursor: 'pointer' }}
                          title={p.estado ? 'Visible en catálogo' : 'Oculto en catálogo'}
                        >
                          <div className="toggle-circle"></div>
                        </div>
                      </td>
                      <td>
                        <button
                          className="accion-btn editar"
                          onClick={() => abrirModalEditar(p)}
                          title="Editar producto"
                        >
                          ✏️ Editar
                        </button>
                        <button
                          className="accion-btn eliminar"
                          onClick={() => handleEliminarProducto(p.idProducto, p.nombre)}
                          title="Eliminar producto"
                        >
                          🗑️
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* MODAL FORMULARIO AGREGAR / EDITAR PRODUCTO */}
      {modalAbierto && (
        <div className="modal-overlay" onClick={cerrarModal}>
          <div className="modal-content" onClick={(e) => e.stopPropagation()}>
            <div className="modal-header">
              <h2>{editandoProducto ? '✏️ Editar Producto' : '🍕 Agregar Producto al Catálogo'}</h2>
              <button className="modal-close" onClick={cerrarModal}>✕</button>
            </div>

            <form onSubmit={handleGuardarProducto} className="modal-form">
              <div className="form-group">
                <label>Nombre del Producto *</label>
                <input
                  type="text"
                  required
                  placeholder="Ej: Pizza Artesanal Cuatro Quesos"
                  value={formNombre}
                  onChange={(e) => setFormNombre(e.target.value)}
                />
              </div>

              <div className="form-row-2">
                <div className="form-group">
                  <div className="label-with-action">
                    <label>Categoría *</label>
                    <button
                      type="button"
                      className="link-btn"
                      onClick={handleCrearCategoriaRapida}
                    >
                      + Nueva Categoría
                    </button>
                  </div>
                  <select
                    value={formIdCategoria}
                    onChange={(e) => setFormIdCategoria(e.target.value)}
                    required
                  >
                    {categorias.map((cat) => (
                      <option key={cat.idCategoria} value={cat.idCategoria}>
                        {cat.nombre}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="form-group">
                  <label>Precio Base (S/) *</label>
                  <input
                    type="number"
                    step="0.50"
                    min="1"
                    required
                    placeholder="32.00"
                    value={formPrecio}
                    onChange={(e) => setFormPrecio(e.target.value)}
                  />
                </div>
              </div>

              <div className="form-group">
                <label>Descripción / Ingredientes (Visible para el cliente)</label>
                <textarea
                  rows={3}
                  placeholder="Ej: Mozzarella, queso azul, salsa pomodoro y orégano fresco."
                  value={formDescripcion}
                  onChange={(e) => setFormDescripcion(e.target.value)}
                />
              </div>

              <div className="form-group">
                <label>Imagen del Producto *</label>
                <label className="image-upload-box">
                  <input type="file" accept="image/jpeg,image/png,image/webp" onChange={handleSeleccionarImagen} />
                  <span className="upload-icon">⬆</span>
                  <strong>{formImagen ? 'Cambiar imagen' : 'Seleccionar imagen'}</strong>
                  <small>JPG, PNG o WEBP · máximo 5 MB</small>
                </label>

                {formImagen && (
                  <div className="preview-container">
                    <span className="preview-label">Vista previa:</span>
                    <img
                      src={formImagen}
                      alt="Vista previa"
                      className="img-preview"
                      onError={(e) => {
                        e.currentTarget.src = IMAGEN_FALLBACK;
                      }}
                    />
                  </div>
                )}
              </div>

              <div className="form-group checkbox-group">
                <label className="checkbox-label">
                  <input
                    type="checkbox"
                    checked={formEstado}
                    onChange={(e) => setFormEstado(e.target.checked)}
                  />
                  <span>Producto disponible y visible en el catálogo</span>
                </label>
              </div>

              <div className="modal-actions">
                <button type="button" className="btn-cancelar" onClick={cerrarModal} disabled={guardando}>
                  Cancelar
                </button>
                <button type="submit" className="btn-guardar" disabled={guardando}>
                  {guardando ? 'Guardando...' : editandoProducto ? 'Actualizar Producto' : 'Guardar y Publicar'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Información del Local */}
      <section className="webadmin-card">
        <h3>Información General del Negocio</h3>
        <p className="info-help">Estos datos se muestran en la cabecera y pie de página de la tienda online.</p>

        <div className="info-grid">
          <div className="info-field">
            <label>Dirección</label>
            <input value={direccion} onChange={e => setDireccion(e.target.value)} />
          </div>
          <div className="info-field">
            <label>Teléfono</label>
            <input value={telefono} onChange={e => setTelefono(e.target.value)} />
          </div>
          <div className="info-field">
            <label>WhatsApp</label>
            <input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} />
          </div>
          <div className="info-field">
            <label>Horario</label>
            <input value={horario} onChange={e => setHorario(e.target.value)} />
          </div>
        </div>

        <button className="guardar-info-btn" onClick={guardarInfo}>
          Guardar Información de Contacto
        </button>
      </section>
    </div>
  );
}

export default WebAdmin;
