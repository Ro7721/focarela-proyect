import React, { useEffect, useState } from 'react';
import './Inventario.css';
import {
  listarInventario,
  crearInventario,
  actualizarInventario,
  eliminarInventario
} from '../../api/inventario/apiinventario';

const UNIDADES_MEDIDA = ['kg', 'L', 'unid', 'gramos', 'latas', 'paquetes', 'bolsas', 'botellas'];

const insumosInicialesFallback = [
  { idInventario: '1', nombreInsumo: 'Masa', cantidad: 50, unidadMedida: 'unid', stockMinimo: 10 },
  { idInventario: '2', nombreInsumo: 'Queso Mozzarella', cantidad: 20, unidadMedida: 'kg', stockMinimo: 3 },
  { idInventario: '3', nombreInsumo: 'Salsa tomate', cantidad: 15, unidadMedida: 'L', stockMinimo: 2 },
  { idInventario: '4', nombreInsumo: 'Pepperoni', cantidad: 8, unidadMedida: 'kg', stockMinimo: 1 },
  { idInventario: '5', nombreInsumo: 'Jamón', cantidad: 10, unidadMedida: 'kg', stockMinimo: 1.5 },
  { idInventario: '6', nombreInsumo: 'Piña', cantidad: 5, unidadMedida: 'kg', stockMinimo: 1 },
  { idInventario: '7', nombreInsumo: 'Gaseosas', cantidad: 48, unidadMedida: 'unid', stockMinimo: 12 },
];

function Inventario() {
  const [insumos, setInsumos] = useState([]);
  const [cargando, setCargando] = useState(true);

  // Estados del Modal
  const [modalAbierto, setModalAbierto] = useState(false);
  const [modoModal, setModoModal] = useState('compra'); // 'compra' | 'nuevo' | 'editar'
  const [guardando, setGuardando] = useState(false);

  // Campos de formulario
  const [idSeleccionado, setIdSeleccionado] = useState('');
  const [nombreInsumo, setNombreInsumo] = useState('');
  const [cantidad, setCantidad] = useState('10');
  const [unidadMedida, setUnidadMedida] = useState('kg');
  const [stockMinimo, setStockMinimo] = useState('2');
  const [costoCompra, setCostoCompra] = useState('');
  const [proveedor, setProveedor] = useState('');

  const cargar = async () => {
    setCargando(true);
    try {
      const data = await listarInventario();
      if (Array.isArray(data) && data.length > 0) {
        setInsumos(data);
      } else {
        // Inicializar insumos base si el inventario está vacío
        for (const insumo of insumosInicialesFallback) {
          try {
            await crearInventario({
              nombreInsumo: insumo.nombreInsumo,
              cantidad: insumo.cantidad,
              unidadMedida: insumo.unidadMedida,
              stockMinimo: insumo.stockMinimo,
            });
          } catch (e) {
            console.error('Error inicializando insumo:', e);
          }
        }
        const dataRecheck = await listarInventario();
        setInsumos(Array.isArray(dataRecheck) && dataRecheck.length > 0 ? dataRecheck : insumosInicialesFallback);
      }
    } catch (err) {
      console.error('Error cargando inventario:', err);
      setInsumos(insumosInicialesFallback);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargar();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const abrirModalCompra = (insumoPreseleccionado = null) => {
    setModoModal('compra');
    if (insumoPreseleccionado) {
      setIdSeleccionado(insumoPreseleccionado.idInventario || insumoPreseleccionado.id);
    } else if (insumos.length > 0) {
      setIdSeleccionado(insumos[0].idInventario || insumos[0].id);
    }
    setCantidad('10');
    setCostoCompra('');
    setProveedor('');
    setModalAbierto(true);
  };

  const abrirModalNuevo = () => {
    setModoModal('nuevo');
    setIdSeleccionado('');
    setNombreInsumo('');
    setCantidad('10');
    setUnidadMedida('kg');
    setStockMinimo('2');
    setCostoCompra('');
    setProveedor('');
    setModalAbierto(true);
  };

  const abrirModalEditar = (insumo) => {
    setModoModal('editar');
    setIdSeleccionado(insumo.idInventario || insumo.id);
    setNombreInsumo(insumo.nombreInsumo || insumo.nombre || '');
    setCantidad(String(insumo.cantidad ?? insumo.stock ?? '0'));
    setUnidadMedida(insumo.unidadMedida || insumo.unidad || 'kg');
    setStockMinimo(String(insumo.stockMinimo ?? insumo.minimo ?? '1'));
    setModalAbierto(true);
  };

  const cerrarModal = () => {
    setModalAbierto(false);
  };

  const insumoSeleccionadoObj = insumos.find(i => (i.idInventario || i.id) === idSeleccionado);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setGuardando(true);

    try {
      if (modoModal === 'compra') {
        if (!insumoSeleccionadoObj) {
          alert('Por favor selecciona un insumo para reabastecer.');
          setGuardando(false);
          return;
        }
        const cantToAdd = parseFloat(cantidad);
        if (isNaN(cantToAdd) || cantToAdd <= 0) {
          alert('Por favor ingresa una cantidad válida.');
          setGuardando(false);
          return;
        }

        const stockActual = Number(insumoSeleccionadoObj.cantidad ?? insumoSeleccionadoObj.stock ?? 0);
        const nuevaCantidad = stockActual + cantToAdd;

        await actualizarInventario(insumoSeleccionadoObj.idInventario || insumoSeleccionadoObj.id, {
          nombreInsumo: insumoSeleccionadoObj.nombreInsumo || insumoSeleccionadoObj.nombre,
          cantidad: nuevaCantidad,
          unidadMedida: insumoSeleccionadoObj.unidadMedida || insumoSeleccionadoObj.unidad || 'kg',
          stockMinimo: insumoSeleccionadoObj.stockMinimo ?? insumoSeleccionadoObj.minimo ?? 0,
        });

        alert(`Compra registrada exitosamente: +${cantToAdd} ${insumoSeleccionadoObj.unidadMedida || 'unid'} de ${insumoSeleccionadoObj.nombreInsumo || insumoSeleccionadoObj.nombre}.`);
      } else if (modoModal === 'nuevo') {
        if (!nombreInsumo.trim()) {
          alert('Por favor escribe el nombre del insumo.');
          setGuardando(false);
          return;
        }
        const cantNum = parseFloat(cantidad);
        const minNum = parseFloat(stockMinimo);

        await crearInventario({
          nombreInsumo: nombreInsumo.trim(),
          cantidad: isNaN(cantNum) ? 0 : cantNum,
          unidadMedida: unidadMedida || 'kg',
          stockMinimo: isNaN(minNum) ? 0 : minNum,
        });

        alert(`Insumo "${nombreInsumo.trim()}" agregado exitosamente al inventario.`);
      } else if (modoModal === 'editar') {
        if (!idSeleccionado) return;
        const cantNum = parseFloat(cantidad);
        const minNum = parseFloat(stockMinimo);

        await actualizarInventario(idSeleccionado, {
          nombreInsumo: nombreInsumo.trim(),
          cantidad: isNaN(cantNum) ? 0 : cantNum,
          unidadMedida: unidadMedida || 'kg',
          stockMinimo: isNaN(minNum) ? 0 : minNum,
        });

        alert(`Insumo "${nombreInsumo.trim()}" actualizado correctamente.`);
      }

      cerrarModal();
      await cargar();
    } catch (err) {
      alert('Error al procesar la solicitud: ' + err.message);
    } finally {
      setGuardando(false);
    }
  };

  const handleEliminar = async (idInventario, nombre) => {
    if (!window.confirm(`¿Seguro que deseas eliminar "${nombre}" del inventario?`)) return;
    try {
      await eliminarInventario(idInventario);
      alert('Insumo eliminado.');
      cargar();
    } catch (e) {
      alert('Error al eliminar insumo: ' + e.message);
    }
  };

  const insumosCriticos = insumos.filter(i => {
    const stock = Number(i.cantidad ?? i.stock ?? 0);
    const minimo = Number(i.stockMinimo ?? i.minimo ?? 0);
    return stock <= minimo;
  });

  return (
    <div className="inventario-page">
      <div className="inventario-header">
        <div>
          <h1>Control de Inventario</h1>
          <p className="inventario-subtitulo">
            Gestión y control de insumos, abastecimiento y stock en tiempo real.
          </p>
        </div>
      </div>

      {/* Tarjetas de Estadísticas */}
      <section className="inventario-stats-grid">
        <div className="inv-stat-card">
          <div className="inv-stat-info">
            <span className="inv-stat-label">Total de Insumos</span>
            <span className="inv-stat-value">{insumos.length}</span>
          </div>
          <span className="inv-stat-icon">📦</span>
        </div>

        <div className="inv-stat-card alerta">
          <div className="inv-stat-info">
            <span className="inv-stat-label">Stock Crítico</span>
            <span className="inv-stat-value rojo">{insumosCriticos.length}</span>
          </div>
          <span className="inv-stat-icon">⚠️</span>
        </div>

        <div className="inv-stat-card ok">
          <div className="inv-stat-info">
            <span className="inv-stat-label">Stock Saludable</span>
            <span className="inv-stat-value verde">{insumos.length - insumosCriticos.length}</span>
          </div>
          <span className="inv-stat-icon">✅</span>
        </div>
      </section>

      {/* Tabla Principal */}
      <section className="inventario-card">
        <div className="inventario-top">
          <div>
            <h3>Insumos y Materia Prima</h3>
            <span className="inv-bd-badge">Inventario General</span>
          </div>
          <div className="inv-btn-group">
            <button className="btn-compra-rapida" onClick={() => abrirModalCompra()}>
              🛒 Registrar Compra
            </button>
            <button className="btn-nuevo-insumo" onClick={abrirModalNuevo}>
              + Nuevo Insumo
            </button>
          </div>
        </div>

        {cargando ? (
          <p style={{ padding: '30px', textAlign: 'center', color: '#888' }}>
            Cargando inventario...
          </p>
        ) : (
          <div className="table-responsive">
            <table className="inventario-table">
              <thead>
                <tr>
                  <th>INSUMO</th>
                  <th>STOCK ACTUAL</th>
                  <th>UNIDAD</th>
                  <th>STOCK MÍNIMO</th>
                  <th>ESTADO</th>
                  <th>ACCIONES</th>
                </tr>
              </thead>
              <tbody>
                {insumos.length === 0 ? (
                  <tr>
                    <td colSpan={6} style={{ textAlign: 'center', padding: '30px', color: '#888' }}>
                      No hay insumos registrados. Haz clic en <strong>+ Nuevo Insumo</strong>.
                    </td>
                  </tr>
                ) : (
                  insumos.map(i => {
                    const nombre = i.nombreInsumo || i.nombre;
                    const stock = Number(i.cantidad ?? i.stock ?? 0);
                    const unidad = i.unidadMedida || i.unidad;
                    const minimo = Number(i.stockMinimo ?? i.minimo ?? 0);
                    const critico = stock <= minimo;
                    const id = i.idInventario || i.id;

                    return (
                      <tr key={id} className={critico ? 'fila-critica' : ''}>
                        <td className="insumo-nombre">
                          <strong>{nombre}</strong>
                        </td>
                        <td className={critico ? 'stock-critico' : 'stock-ok'}>
                          {stock}
                        </td>
                        <td>
                          <span className="unidad-tag">{unidad}</span>
                        </td>
                        <td>{minimo}</td>
                        <td>
                          <span className={`estado-pill ${critico ? 'critico' : 'ok'}`}>
                            {critico ? '⚠️ Crítico' : '✓ Normal'}
                          </span>
                        </td>
                        <td className="acciones-td">
                          <button
                            className="btn-accion-reabastecer"
                            onClick={() => abrirModalCompra(i)}
                            title="Registrar compra / sumar stock"
                          >
                            ➕ Reabastecer
                          </button>
                          <button
                            className="btn-accion-editar"
                            onClick={() => abrirModalEditar(i)}
                            title="Editar insumo"
                          >
                            ✏️
                          </button>
                          <button
                            className="btn-accion-eliminar"
                            onClick={() => handleEliminar(id, nombre)}
                            title="Eliminar insumo"
                          >
                            🗑️
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        )}

        <p className="inventario-nota">
          ✓ Los insumos se actualizan en tiempo real con las operaciones del restaurante.
        </p>
      </section>

      {/* MODAL FORMULARIO DE COMPRA / INSUMO */}
      {modalAbierto && (
        <div className="modal-overlay" onClick={cerrarModal}>
          <div className="modal-content inv-modal" onClick={e => e.stopPropagation()}>
            <div className="modal-header">
              <div>
                <h2>
                  {modoModal === 'compra' && '🛒 Registrar Compra / Reabastecimiento'}
                  {modoModal === 'nuevo' && '📦 Registrar Nuevo Insumo'}
                  {modoModal === 'editar' && '✏️ Editar Insumo'}
                </h2>
                <p className="modal-sub">
                  {modoModal === 'compra' && 'Ingresa la cantidad comprada para sumar al stock disponible.'}
                  {modoModal === 'nuevo' && 'Registra un nuevo insumo con su unidad de medida y alerta mínima.'}
                  {modoModal === 'editar' && 'Modifica los datos del insumo seleccionado.'}
                </p>
              </div>
              <button className="modal-close" onClick={cerrarModal}>✕</button>
            </div>

            {/* Pestañas de modo si no es edición */}
            {modoModal !== 'editar' && (
              <div className="inv-modal-tabs">
                <button
                  type="button"
                  className={`inv-tab-btn ${modoModal === 'compra' ? 'activo' : ''}`}
                  onClick={() => setModoModal('compra')}
                >
                  🛒 Reabastecer Insumo
                </button>
                <button
                  type="button"
                  className={`inv-tab-btn ${modoModal === 'nuevo' ? 'activo' : ''}`}
                  onClick={() => setModoModal('nuevo')}
                >
                  ➕ Nuevo Insumo
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="modal-form">
              {/* MODO COMPRA */}
              {modoModal === 'compra' && (
                <>
                  <div className="form-group">
                    <label>Insumo a Reabastecer *</label>
                    <select
                      value={idSeleccionado}
                      onChange={e => setIdSeleccionado(e.target.value)}
                      required
                    >
                      {insumos.map(ins => (
                        <option key={ins.idInventario || ins.id} value={ins.idInventario || ins.id}>
                          {ins.nombreInsumo || ins.nombre} (Stock actual: {ins.cantidad ?? ins.stock ?? 0} {ins.unidadMedida || ins.unidad})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label>Cantidad Comprada *</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0.1"
                        required
                        placeholder="Ej: 10"
                        value={cantidad}
                        onChange={e => setCantidad(e.target.value)}
                      />
                    </div>

                    <div className="form-group">
                      <label>Costo Total S/ (Opcional)</label>
                      <input
                        type="number"
                        step="0.5"
                        placeholder="Ej: 45.00"
                        value={costoCompra}
                        onChange={e => setCostoCompra(e.target.value)}
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Proveedor / Observación (Opcional)</label>
                    <input
                      type="text"
                      placeholder="Ej: Distribuidora Los Andes"
                      value={proveedor}
                      onChange={e => setProveedor(e.target.value)}
                    />
                  </div>

                  {insumoSeleccionadoObj && (
                    <div className="calculo-box">
                      <div className="calc-row">
                        <span>Stock Actual:</span>
                        <strong>{insumoSeleccionadoObj.cantidad ?? insumoSeleccionadoObj.stock ?? 0} {insumoSeleccionadoObj.unidadMedida || 'unid'}</strong>
                      </div>
                      <div className="calc-row">
                        <span>Cantidad a Sumar:</span>
                        <strong style={{ color: '#2e7d32' }}>+{parseFloat(cantidad) || 0} {insumoSeleccionadoObj.unidadMedida || 'unid'}</strong>
                      </div>
                      <div className="calc-total">
                        <span>Nuevo Stock Total:</span>
                        <span className="calc-total-valor">
                          {(Number(insumoSeleccionadoObj.cantidad ?? insumoSeleccionadoObj.stock ?? 0) + (parseFloat(cantidad) || 0)).toFixed(1)} {insumoSeleccionadoObj.unidadMedida || 'unid'}
                        </span>
                      </div>
                    </div>
                  )}
                </>
              )}

              {/* MODO NUEVO / EDITAR */}
              {(modoModal === 'nuevo' || modoModal === 'editar') && (
                <>
                  <div className="form-group">
                    <label>Nombre del Insumo *</label>
                    <input
                      type="text"
                      required
                      placeholder="Ej: Queso Gouda, Harina Especial, Champiñones"
                      value={nombreInsumo}
                      onChange={e => setNombreInsumo(e.target.value)}
                    />
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label>{modoModal === 'editar' ? 'Stock Actual' : 'Cantidad Inicial'} *</label>
                      <input
                        type="number"
                        step="0.1"
                        min="0"
                        required
                        placeholder="Ej: 20"
                        value={cantidad}
                        onChange={e => setCantidad(e.target.value)}
                      />
                    </div>

                    <div className="form-group">
                      <label>Unidad de Medida *</label>
                      <select
                        value={unidadMedida}
                        onChange={e => setUnidadMedida(e.target.value)}
                        required
                      >
                        {UNIDADES_MEDIDA.map(u => (
                          <option key={u} value={u}>{u}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="form-group">
                    <label>Stock Mínimo de Alerta *</label>
                    <input
                      type="number"
                      step="0.1"
                      min="0"
                      required
                      placeholder="Ej: 3"
                      value={stockMinimo}
                      onChange={e => setStockMinimo(e.target.value)}
                    />
                    <span className="input-hint">
                      Se mostrará alerta si el stock baja de este límite.
                    </span>
                  </div>
                </>
              )}

              <div className="modal-actions">
                <button type="button" className="btn-cancelar" onClick={cerrarModal} disabled={guardando}>
                  Cancelar
                </button>
                <button type="submit" className="btn-guardar" disabled={guardando}>
                  {guardando
                    ? 'Procesando...'
                    : modoModal === 'compra'
                    ? 'Confirmar Compra'
                    : modoModal === 'nuevo'
                    ? 'Guardar Insumo'
                    : 'Actualizar Insumo'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}

export default Inventario;