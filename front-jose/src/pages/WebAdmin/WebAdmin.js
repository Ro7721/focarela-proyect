import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './WebAdmin.css';
import { listarProductos, crearProducto, actualizarProducto, eliminarProducto } from '../../api/producto/apiproducto';
import { listarCategorias, crearCategoria } from '../../api/categoriap/apicategoriap';

const imagenFallback = '/focarela.jpg';
const formVacio = { nombre: '', categoria: '', precio: '', descripcion: '', imagen: '', estado: true };
const errorDeNegocio = respuesta => respuesta?.type === 'error' ? respuesta.listMessage?.join(' ') || 'La operación no fue aceptada.' : '';

function WebAdmin() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('todas');
  const [filtroEstado, setFiltroEstado] = useState('publicados');
  const [productoDialogo, setProductoDialogo] = useState(false);
  const [categoriaDialogo, setCategoriaDialogo] = useState(false);
  const [productoEditando, setProductoEditando] = useState(null);
  const [form, setForm] = useState(formVacio);
  const [formCategoria, setFormCategoria] = useState({ nombre: '', descripcion: '' });

  const cargar = useCallback(async () => {
    setCargando(true); setError('');
    try {
      const [productosData, categoriasData] = await Promise.all([listarProductos(), listarCategorias()]);
      setProductos(Array.isArray(productosData) ? productosData : []);
      setCategorias(Array.isArray(categoriasData) ? categoriasData : []);
    } catch (e) { setError(e.message || 'No se pudo cargar el catálogo.'); }
    finally { setCargando(false); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const publicados = productos.filter(p => p.estado).length;
  const filtrados = useMemo(() => productos.filter(p => {
    const texto = `${p.nombre || ''} ${p.descripcion || ''}`.toLowerCase();
    return texto.includes(busqueda.trim().toLowerCase())
      && (filtroCategoria === 'todas' || p.idCategoria === filtroCategoria)
      && (filtroEstado === 'todos' || (filtroEstado === 'publicados' ? p.estado : !p.estado));
  }), [productos, busqueda, filtroCategoria, filtroEstado]);

  function abrirNuevo() { setProductoEditando(null); setForm({ ...formVacio, categoria: categorias[0]?.idCategoria || '' }); setError(''); setProductoDialogo(true); }
  function abrirEdicion(producto) {
    setProductoEditando(producto);
    setForm({ nombre: producto.nombre || '', categoria: producto.idCategoria || '', precio: String(producto.precio ?? ''), descripcion: producto.descripcion || '', imagen: producto.imagen || '', estado: Boolean(producto.estado) });
    setError(''); setProductoDialogo(true);
  }
  function cerrarProducto() { if (!guardando) { setProductoDialogo(false); setProductoEditando(null); setError(''); } }

  function seleccionarImagen(event) {
    const archivo = event.target.files?.[0]; if (!archivo) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(archivo.type)) { setError('Usa una imagen JPG, PNG o WEBP.'); event.target.value = ''; return; }
    if (archivo.size > 5 * 1024 * 1024) { setError('La imagen debe pesar menos de 5 MB.'); event.target.value = ''; return; }
    const lector = new FileReader();
    lector.onload = () => { setForm(prev => ({ ...prev, imagen: String(lector.result) })); setError(''); };
    lector.onerror = () => setError('No se pudo leer la imagen seleccionada.');
    lector.readAsDataURL(archivo);
  }

  async function guardarProducto(event) {
    event.preventDefault(); setError('');
    const precio = Number(form.precio);
    if (!form.nombre.trim() || !form.categoria || !Number.isFinite(precio) || precio <= 0 || !form.imagen) { setError('Completa nombre, categoría, un precio mayor a cero y una imagen.'); return; }
    setGuardando(true);
    const payload = { idCategoria: form.categoria, nombre: form.nombre.trim(), descripcion: form.descripcion.trim(), precio, imagen: form.imagen, estado: form.estado };
    try {
      const respuesta = productoEditando ? await actualizarProducto(productoEditando.idProducto, payload) : await crearProducto(payload);
      if (!respuesta?.idProducto) throw new Error(respuesta?.listMessage?.join(' ') || 'El servidor no confirmó el producto.');
      const mensaje = errorDeNegocio(respuesta); if (mensaje) throw new Error(mensaje);
      setProductoDialogo(false); setProductoEditando(null); setAviso(productoEditando ? 'Producto actualizado.' : 'Producto publicado.'); await cargar();
    } catch (e) { setError(e.message || 'No se pudo guardar el producto.'); }
    finally { setGuardando(false); }
  }

  async function cambiarDisponibilidad(producto) {
    setError('');
    try {
      const respuesta = await actualizarProducto(producto.idProducto, { idCategoria: producto.idCategoria, nombre: producto.nombre, descripcion: producto.descripcion || '', precio: producto.precio, imagen: producto.imagen || '', estado: !producto.estado });
      if (!respuesta?.idProducto) throw new Error(respuesta?.listMessage?.join(' ') || 'El servidor no confirmó el cambio de visibilidad.');
      const mensaje = errorDeNegocio(respuesta); if (mensaje) throw new Error(mensaje);
      setAviso(producto.estado ? 'Producto ocultado del catálogo.' : 'Producto publicado en el catálogo.'); await cargar();
    } catch (e) { setError(e.message || 'No se pudo cambiar la visibilidad.'); }
  }

  async function darDeBaja(producto) {
    if (!window.confirm(`¿Ocultar “${producto.nombre}” del catálogo?`)) return;
    setError('');
    try {
      const respuesta = await eliminarProducto(producto.idProducto);
      if (respuesta?.type === 'error') throw new Error(respuesta.listMessage?.join(' ') || 'El backend rechazó el retiro.');
      setProductos(actuales => actuales.map(item => String(item.idProducto) === String(producto.idProducto) ? { ...item, estado: false } : item));
      setAviso('Producto retirado de la tienda. Puedes encontrarlo en el filtro “Ocultos”.');
    }
    catch (e) { setError(e.message || 'No se pudo retirar el producto.'); }
  }

  async function guardarCategoria(event) {
    event.preventDefault(); setError('');
    if (!formCategoria.nombre.trim()) { setError('Escribe un nombre para la categoría.'); return; }
    setGuardando(true);
    try {
      const respuesta = await crearCategoria({ nombre: formCategoria.nombre.trim(), descripcion: formCategoria.descripcion.trim() });
      if (!respuesta?.idCategoria) throw new Error(respuesta?.listMessage?.join(' ') || 'El servidor no confirmó la categoría.');
      const mensaje = errorDeNegocio(respuesta); if (mensaje) throw new Error(mensaje);
      setCategoriaDialogo(false); setFormCategoria({ nombre: '', descripcion: '' }); setAviso('Categoría creada.'); await cargar();
      if (respuesta?.idCategoria) setForm(prev => ({ ...prev, categoria: respuesta.idCategoria }));
    } catch (e) { setError(e.message || 'No se pudo crear la categoría.'); }
    finally { setGuardando(false); }
  }

  return <main className="catalog-page">
    <header className="catalog-heading"><div><p className="catalog-eyebrow">TIENDA · CONTENIDO</p><h1>Catálogo</h1><p>Administra los productos, precios y categorías que aparecen en la tienda.</p></div><div className="catalog-heading-actions"><button type="button" className="catalog-button secondary" onClick={cargar} disabled={cargando}>Actualizar</button><button type="button" className="catalog-button primary" onClick={abrirNuevo}>＋ Nuevo producto</button></div></header>
    {error && !productoDialogo && !categoriaDialogo && <div className="catalog-alert error" role="alert">{error}</div>}{aviso && <div className="catalog-alert success" role="status">{aviso}<button type="button" aria-label="Cerrar aviso" onClick={() => setAviso('')}>×</button></div>}

    <section className="catalog-summary"><article><span className="catalog-summary-icon blue">▦</span><div><span>Total de productos</span><strong>{cargando ? '—' : productos.length}</strong></div></article><article><span className="catalog-summary-icon green">✓</span><div><span>Disponibles en tienda</span><strong>{cargando ? '—' : publicados}</strong></div></article><article><span className="catalog-summary-icon amber">▤</span><div><span>Categorías</span><strong>{cargando ? '—' : categorias.length}</strong></div></article></section>

    <section className="catalog-panel"><div className="catalog-panel-heading"><div><h2>Productos</h2><p>Revisa rápidamente lo que está publicado y su precio.</p></div><button type="button" className="catalog-text-button" onClick={() => { setError(''); setCategoriaDialogo(true); }}>＋ Nueva categoría</button></div>
      <div className="catalog-toolbar"><label className="catalog-search"><span aria-hidden="true">⌕</span><input type="search" aria-label="Buscar productos" placeholder="Buscar por nombre o descripción…" value={busqueda} onChange={e => setBusqueda(e.target.value)} /></label><div className="catalog-filters"><select aria-label="Filtrar por categoría" value={filtroCategoria} onChange={e => setFiltroCategoria(e.target.value)}><option value="todas">Todas las categorías</option>{categorias.map(c => <option key={c.idCategoria} value={c.idCategoria}>{c.nombre}</option>)}</select><select aria-label="Filtrar por publicación" value={filtroEstado} onChange={e => setFiltroEstado(e.target.value)}><option value="todos">Todos los estados</option><option value="publicados">Disponibles</option><option value="ocultos">Ocultos</option></select></div></div>
      {cargando ? <div className="catalog-empty"><span className="catalog-spinner" />Cargando catálogo…</div> : error && productos.length === 0 ? <div className="catalog-empty"><strong>No se pudo cargar el catálogo.</strong><p>{error}</p><button type="button" className="catalog-button secondary" onClick={cargar}>Reintentar</button></div> : filtrados.length === 0 ? <div className="catalog-empty"><span className="catalog-empty-icon">⌕</span><strong>{productos.length ? 'No encontramos productos' : 'Tu catálogo está vacío'}</strong><p>{productos.length ? 'Prueba otra búsqueda o cambia los filtros.' : 'Agrega un producto para empezar a mostrar tu menú.'}</p>{!productos.length && <button type="button" className="catalog-button primary" onClick={abrirNuevo}>＋ Agregar primer producto</button>}</div> : <div className="catalog-grid">{filtrados.map(producto => <article className={`product-card ${!producto.estado ? 'is-hidden' : ''}`} key={producto.idProducto}><div className="product-image-wrap"><img src={producto.imagen || imagenFallback} alt={producto.nombre} onError={e => { e.currentTarget.src = imagenFallback; }} /><span className={`product-state ${producto.estado ? 'available' : 'hidden'}`}>{producto.estado ? 'Disponible' : 'Oculto'}</span><button className="product-edit-icon" type="button" aria-label={`Editar ${producto.nombre}`} onClick={() => abrirEdicion(producto)}>✎</button></div><div className="product-card-body"><div className="product-card-meta"><span>{producto.categoriaNombre || categorias.find(c => c.idCategoria === producto.idCategoria)?.nombre || 'Sin categoría'}</span><strong>S/ {Number(producto.precio || 0).toFixed(2)}</strong></div><h3>{producto.nombre}</h3><p>{producto.descripcion || 'Sin descripción.'}</p><footer><button type="button" className="product-publish" onClick={() => cambiarDisponibilidad(producto)}>{producto.estado ? 'Ocultar en tienda' : 'Publicar'}</button><button type="button" className="product-remove" onClick={() => darDeBaja(producto)}>Retirar</button></footer></div></article>)}</div>}
      <div className="catalog-panel-footer">Mostrando {filtrados.length} de {productos.length} productos</div>
    </section>

    {productoDialogo && <div className="catalog-backdrop" onMouseDown={e => e.target === e.currentTarget && cerrarProducto()}><section className="catalog-dialog" role="dialog" aria-modal="true" aria-labelledby="product-dialog-title"><header><div><p className="catalog-eyebrow">DETALLE DEL PRODUCTO</p><h2 id="product-dialog-title">{productoEditando ? 'Editar producto' : 'Nuevo producto'}</h2><p>Completa cómo se mostrará en la tienda.</p></div><button type="button" className="catalog-close" aria-label="Cerrar" onClick={cerrarProducto}>×</button></header><form onSubmit={guardarProducto}>
      <label className="catalog-field">Nombre<input autoFocus value={form.nombre} onChange={e => setForm({ ...form, nombre: e.target.value })} maxLength={100} placeholder="Ej. Pizza cuatro quesos" required /></label>
      <div className="catalog-form-grid"><label className="catalog-field">Categoría<select value={form.categoria} onChange={e => setForm({ ...form, categoria: e.target.value })} required><option value="">Selecciona categoría</option>{categorias.map(c => <option key={c.idCategoria} value={c.idCategoria}>{c.nombre}</option>)}</select></label><label className="catalog-field">Precio (S/)<input type="number" min="0.01" step="0.01" inputMode="decimal" value={form.precio} onChange={e => setForm({ ...form, precio: e.target.value })} placeholder="0.00" required /></label></div>
      <label className="catalog-field">Descripción<textarea rows="3" maxLength={1000} value={form.descripcion} onChange={e => setForm({ ...form, descripcion: e.target.value })} placeholder="Ingredientes o detalles para el cliente" /></label>
      <div className="catalog-field"><span>Imagen</span><label className="catalog-upload"><input type="file" accept="image/jpeg,image/png,image/webp" onChange={seleccionarImagen} /><span className="catalog-upload-icon">↑</span><strong>{form.imagen ? 'Cambiar imagen' : 'Seleccionar imagen'}</strong><small>JPG, PNG o WEBP · máximo 5 MB</small></label>{form.imagen && <img className="catalog-preview" src={form.imagen} alt="Vista previa del producto" onError={e => { e.currentTarget.src = imagenFallback; }} />}</div>
      <label className="catalog-checkbox"><input type="checkbox" checked={form.estado} onChange={e => setForm({ ...form, estado: e.target.checked })} /><span><strong>Disponible en tienda</strong><small>El producto se muestra a los clientes cuando está activo.</small></span></label>
      {error && <div className="catalog-alert error" role="alert">{error}</div>}<footer><button type="button" className="catalog-button secondary" onClick={cerrarProducto} disabled={guardando}>Cancelar</button><button type="submit" className="catalog-button primary" disabled={guardando || categorias.length === 0}>{guardando ? 'Guardando…' : productoEditando ? 'Guardar cambios' : 'Crear producto'}</button></footer>
      {categorias.length === 0 && <p className="catalog-form-note">Crea una categoría antes de registrar productos.</p>}
    </form></section></div>}

    {categoriaDialogo && <div className="catalog-backdrop" onMouseDown={e => e.target === e.currentTarget && !guardando && setCategoriaDialogo(false)}><section className="catalog-dialog category-dialog" role="dialog" aria-modal="true" aria-labelledby="category-dialog-title"><header><div><p className="catalog-eyebrow">ORGANIZACIÓN DEL MENÚ</p><h2 id="category-dialog-title">Nueva categoría</h2><p>Las categorías ayudan a organizar los productos de la tienda.</p></div><button type="button" className="catalog-close" aria-label="Cerrar" onClick={() => setCategoriaDialogo(false)}>×</button></header><form onSubmit={guardarCategoria}><label className="catalog-field">Nombre<input autoFocus maxLength={100} value={formCategoria.nombre} onChange={e => setFormCategoria({ ...formCategoria, nombre: e.target.value })} placeholder="Ej. Bebidas" required /></label><label className="catalog-field">Descripción<textarea rows="3" maxLength={500} value={formCategoria.descripcion} onChange={e => setFormCategoria({ ...formCategoria, descripcion: e.target.value })} placeholder="Descripción opcional" /></label>{error && <div className="catalog-alert error" role="alert">{error}</div>}<footer><button type="button" className="catalog-button secondary" onClick={() => setCategoriaDialogo(false)} disabled={guardando}>Cancelar</button><button type="submit" className="catalog-button primary" disabled={guardando}>{guardando ? 'Creando…' : 'Crear categoría'}</button></footer></form></section></div>}
  </main>;
}

export default WebAdmin;
