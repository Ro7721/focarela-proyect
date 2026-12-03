import React, { useCallback, useEffect, useMemo, useState } from 'react';
import './Inventario.css';
import { listarInventario, crearInventario, actualizarInventario, eliminarInventario } from '../../api/inventario/apiinventario';

const vacio = { nombreInsumo: '', cantidad: '', unidadMedida: 'unid', stockMinimo: '' };
const unidades = ['unid', 'kg', 'g', 'L', 'ml', 'paquetes', 'bolsas', 'botellas', 'latas'];
const errorDeNegocio = respuesta => respuesta?.type === 'error' ? respuesta.listMessage?.join(' ') || 'La operación no fue aceptada.' : '';
const datosDe = item => ({
  id: item.idInventario,
  nombre: item.nombreInsumo || 'Insumo sin nombre',
  cantidad: Number(item.cantidad ?? 0),
  unidad: item.unidadMedida || 'unid',
  minimo: Number(item.stockMinimo ?? 0),
});

function Inventario() {
  const [insumos, setInsumos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [error, setError] = useState('');
  const [aviso, setAviso] = useState('');
  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('todos');
  const [dialogo, setDialogo] = useState('');
  const [seleccionado, setSeleccionado] = useState(null);
  const [form, setForm] = useState(vacio);

  const cargar = useCallback(async () => {
    setCargando(true); setError('');
    try {
      const datos = await listarInventario();
      setInsumos(Array.isArray(datos) ? datos : []);
    } catch (e) { setError(e.message || 'No se pudo cargar el inventario.'); }
    finally { setCargando(false); }
  }, []);
  useEffect(() => { cargar(); }, [cargar]);

  const filas = useMemo(() => insumos.map(datosDe), [insumos]);
  const criticos = filas.filter(i => i.cantidad <= i.minimo);
  const filtrados = filas.filter(i => {
    const coincideTexto = i.nombre.toLowerCase().includes(busqueda.trim().toLowerCase());
    return coincideTexto && (filtro === 'todos' || (filtro === 'criticos' ? i.cantidad <= i.minimo : i.cantidad > i.minimo));
  });

  function abrirNuevo() { setSeleccionado(null); setForm(vacio); setError(''); setDialogo('nuevo'); }
  function abrirEdicion(item) { setSeleccionado(item); setForm({ nombreInsumo: item.nombre, cantidad: String(item.cantidad), unidadMedida: item.unidad, stockMinimo: String(item.minimo) }); setError(''); setDialogo('editar'); }
  function abrirAjuste(item) { setSeleccionado(item); setForm({ ...vacio, unidadMedida: item.unidad }); setError(''); setDialogo('ajustar'); }
  function cerrarDialogo() { if (!guardando) { setDialogo(''); setError(''); } }

  async function guardar(event) {
    event.preventDefault(); setError('');
    const cantidad = Number(form.cantidad);
    const minimo = Number(form.stockMinimo);
    if (!Number.isFinite(cantidad) || cantidad < 0 || (dialogo === 'ajustar' && cantidad <= 0) || String(form.cantidad).split('.')[1]?.length > 2) { setError('Ingresa una cantidad válida con hasta dos decimales.'); return; }
    if (dialogo !== 'ajustar' && (!form.nombreInsumo.trim() || form.nombreInsumo.trim().length > 100 || !Number.isFinite(minimo) || minimo < 0 || String(form.stockMinimo).split('.')[1]?.length > 2)) { setError('Completa el nombre, la cantidad y un stock mínimo válido con hasta dos decimales.'); return; }
    setGuardando(true);
    try {
      let respuesta;
      if (dialogo === 'nuevo') respuesta = await crearInventario({ ...form, nombreInsumo: form.nombreInsumo.trim(), cantidad, stockMinimo: minimo });
      if (dialogo === 'editar') respuesta = await actualizarInventario(seleccionado.id, { ...form, nombreInsumo: form.nombreInsumo.trim(), cantidad, stockMinimo: minimo });
      if (dialogo === 'ajustar') respuesta = await actualizarInventario(seleccionado.id, { nombreInsumo: seleccionado.nombre, cantidad: seleccionado.cantidad + cantidad, unidadMedida: seleccionado.unidad, stockMinimo: seleccionado.minimo });
      if (!respuesta?.idInventario) throw new Error(respuesta?.listMessage?.join(' ') || 'El servidor no confirmó el cambio de inventario.');
      const mensaje = errorDeNegocio(respuesta); if (mensaje) throw new Error(mensaje);
      setDialogo(''); setAviso(dialogo === 'nuevo' ? 'Insumo creado.' : dialogo === 'editar' ? 'Datos del insumo actualizados.' : 'Existencia actualizada.');
      await cargar();
    } catch (e) { setError(e.message || 'No se pudo guardar el insumo.'); }
    finally { setGuardando(false); }
  }

  async function eliminar(item) {
    if (!window.confirm(`¿Eliminar “${item.nombre}” del inventario?`)) return;
    setError('');
    try { await eliminarInventario(item.id); setAviso('Insumo eliminado.'); await cargar(); }
    catch (e) { setError(e.message || 'No se pudo eliminar el insumo.'); }
  }

  return <main className="inventario-page">
    <header className="inv-page-heading"><div><p className="inv-eyebrow">OPERACIONES · EXISTENCIAS</p><h1>Inventario</h1><p>Controla insumos y recibe avisos cuando el stock llega al mínimo.</p></div><div className="inv-heading-actions"><button className="inv-secondary-button" type="button" onClick={cargar} disabled={cargando}>Actualizar</button><button className="inv-primary-button" type="button" onClick={abrirNuevo}>＋ Nuevo insumo</button></div></header>
    {error && !dialogo && <div className="inv-alert inv-alert-error" role="alert">{error}</div>}
    {aviso && <div className="inv-alert inv-alert-success" role="status">{aviso}<button type="button" aria-label="Cerrar aviso" onClick={() => setAviso('')}>×</button></div>}

    <section className="inv-metrics" aria-label="Resumen de inventario">
      <article className="inv-metric"><span className="inv-metric-icon">▦</span><div><span className="inv-metric-label">Insumos registrados</span><strong>{cargando ? '—' : filas.length}</strong></div></article>
      <article className="inv-metric inv-metric-warning"><span className="inv-metric-icon">!</span><div><span className="inv-metric-label">Requieren reposición</span><strong>{cargando ? '—' : criticos.length}</strong></div></article>
      <article className="inv-metric inv-metric-ok"><span className="inv-metric-icon">✓</span><div><span className="inv-metric-label">Sobre el mínimo</span><strong>{cargando ? '—' : filas.length - criticos.length}</strong></div></article>
    </section>

    <section className="inv-panel">
      <div className="inv-panel-heading"><div><h2>Insumos</h2><p>{filtrados.length} de {filas.length} registros</p></div><span className="inv-live-tag"><i /> Sincronizado con el servidor</span></div>
      <div className="inv-toolbar"><label className="inv-search"><span aria-hidden="true">⌕</span><input type="search" value={busqueda} onChange={e => setBusqueda(e.target.value)} placeholder="Buscar insumo…" aria-label="Buscar insumo" /></label><div className="inv-filter" role="group" aria-label="Filtrar inventario"><button type="button" className={filtro === 'todos' ? 'selected' : ''} onClick={() => setFiltro('todos')}>Todos</button><button type="button" className={filtro === 'criticos' ? 'selected' : ''} onClick={() => setFiltro('criticos')}>Stock crítico <span>{criticos.length}</span></button><button type="button" className={filtro === 'ok' ? 'selected' : ''} onClick={() => setFiltro('ok')}>En nivel</button></div></div>
      {cargando ? <div className="inv-empty"><span className="inv-spinner" />Cargando inventario…</div> : error ? <div className="inv-empty"><p>No se pudo consultar el inventario.</p><button className="inv-secondary-button" type="button" onClick={cargar}>Reintentar</button></div> : filtrados.length === 0 ? <div className="inv-empty"><span className="inv-empty-icon">⌕</span><strong>{filas.length ? 'No encontramos insumos' : 'Aún no hay insumos'}</strong><p>{filas.length ? 'Prueba otra búsqueda o cambia el filtro.' : 'Agrega el primer insumo para empezar a controlar las existencias.'}</p>{!filas.length && <button className="inv-primary-button" type="button" onClick={abrirNuevo}>＋ Crear primer insumo</button>}</div> : <div className="inv-table-wrap"><table className="inv-table"><thead><tr><th>INSUMO</th><th>EXISTENCIA</th><th>STOCK MÍNIMO</th><th>ESTADO</th><th className="inv-actions-head">ACCIONES</th></tr></thead><tbody>{filtrados.map(item => { const critico = item.cantidad <= item.minimo; return <tr key={item.id}><td><div className="inv-name-cell"><span className="inv-item-mark">{item.nombre.slice(0, 1).toUpperCase()}</span><strong>{item.nombre}</strong></div></td><td><strong className={critico ? 'inv-quantity-critical' : 'inv-quantity'}>{item.cantidad}</strong><span className="inv-unit"> {item.unidad}</span></td><td>{item.minimo} <span className="inv-unit">{item.unidad}</span></td><td><span className={`inv-status ${critico ? 'critical' : 'normal'}`}><i />{critico ? 'Reponer' : 'En nivel'}</span></td><td><div className="inv-row-actions"><button type="button" onClick={() => abrirAjuste(item)}>＋ Ajustar stock</button><button type="button" className="inv-icon-action" aria-label={`Editar ${item.nombre}`} title="Editar insumo" onClick={() => abrirEdicion(item)}>✎</button><button type="button" className="inv-icon-action danger" aria-label={`Eliminar ${item.nombre}`} title="Eliminar insumo" onClick={() => eliminar(item)}>⌫</button></div></td></tr>; })}</tbody></table></div>}
      <p className="inv-footnote">Los ajustes modifican la existencia actual. El backend todavía no registra movimientos, costos ni proveedores.</p>
    </section>

    {dialogo && <div className="inv-dialog-backdrop" onMouseDown={e => e.target === e.currentTarget && cerrarDialogo()}><section className="inv-dialog" role="dialog" aria-modal="true" aria-labelledby="inv-dialog-title"><header><div><p className="inv-eyebrow">INVENTARIO</p><h2 id="inv-dialog-title">{dialogo === 'nuevo' ? 'Nuevo insumo' : dialogo === 'editar' ? 'Editar insumo' : 'Ajustar existencia'}</h2><p>{dialogo === 'ajustar' ? `Existencia actual: ${seleccionado.cantidad} ${seleccionado.unidad}. Ingresa las unidades que vas a sumar.` : 'Completa los datos que se guardarán en el inventario.'}</p></div><button type="button" className="inv-dialog-close" aria-label="Cerrar" onClick={cerrarDialogo}>×</button></header><form onSubmit={guardar}>
      {dialogo === 'ajustar' ? <label className="inv-field">Cantidad a sumar<input type="number" min="0.01" step="0.01" inputMode="decimal" autoFocus value={form.cantidad} onChange={e => setForm({ ...form, cantidad: e.target.value })} required /><small>El nuevo total será {seleccionado.cantidad + (Number(form.cantidad) || 0)} {seleccionado.unidad}.</small></label> : <><label className="inv-field">Nombre del insumo<input autoFocus value={form.nombreInsumo} onChange={e => setForm({ ...form, nombreInsumo: e.target.value })} maxLength={100} placeholder="Ej. Harina, mozzarella…" required /></label><div className="inv-form-grid"><label className="inv-field">{dialogo === 'nuevo' ? 'Existencia inicial' : 'Existencia actual'}<input type="number" min="0" step="0.01" inputMode="decimal" value={form.cantidad} onChange={e => setForm({ ...form, cantidad: e.target.value })} required /></label><label className="inv-field">Unidad<select value={form.unidadMedida} onChange={e => setForm({ ...form, unidadMedida: e.target.value })}>{unidades.map(u => <option key={u}>{u}</option>)}</select></label></div><label className="inv-field">Avisar cuando llegue a<input type="number" min="0" step="0.01" inputMode="decimal" value={form.stockMinimo} onChange={e => setForm({ ...form, stockMinimo: e.target.value })} required /><small>Cuando la existencia sea igual o menor, aparecerá como “Reponer”.</small></label></>}
      {error && <div className="inv-alert inv-alert-error" role="alert">{error}</div>}<footer><button className="inv-secondary-button" type="button" onClick={cerrarDialogo} disabled={guardando}>Cancelar</button><button className="inv-primary-button" type="submit" disabled={guardando}>{guardando ? 'Guardando…' : dialogo === 'nuevo' ? 'Crear insumo' : dialogo === 'editar' ? 'Guardar cambios' : 'Actualizar existencia'}</button></footer>
    </form></section></div>}
  </main>;
}

export default Inventario;
