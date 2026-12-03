import React, { useEffect, useState } from 'react';
import './Gastos.css';
import {
  listarGastos,
  crearGasto,
  actualizarGasto,
  eliminarGasto
} from '../../api/gasto/apigasto';
import {
  listarCategoriasGasto,
  crearCategoriaGasto
} from '../../api/categoriagasto/apicategoriagasto';

function Gastos() {
  const [gastos, setGastos] = useState([]);
  const [categorias, setCategorias] = useState([]);
  const [fecha, setFecha] = useState(new Date().toISOString().split('T')[0]);
  const [categoriaSeleccionada, setCategoriaSeleccionada] = useState('');
  const [monto, setMonto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [editandoId, setEditandoId] = useState(null);
  const [cargando, setCargando] = useState(true);
  const [categoriaModal, setCategoriaModal] = useState(false);
  const [nombreCategoria, setNombreCategoria] = useState('');
  const [guardando, setGuardando] = useState(false);

  const cargarDatos = async () => {
    setCargando(true);
    try {
      const cats = await listarCategoriasGasto();
      setCategorias(Array.isArray(cats) ? cats : []);
      if (Array.isArray(cats) && cats.length > 0 && !categoriaSeleccionada) {
        setCategoriaSeleccionada(cats[0].idCategoriaGasto);
      }

      const gastosData = await listarGastos();
      setGastos(Array.isArray(gastosData) ? gastosData : []);
    } catch (err) {
      console.error('Error cargando gastos:', err);
    } finally {
      setCargando(false);
    }
  };

  useEffect(() => {
    cargarDatos();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const totalMes = gastos.reduce((sum, g) => sum + Number(g.monto || 0), 0);

  const totalesPorTipo = gastos.reduce((acc, g) => {
    const nombreTipo = g.categoriaGasto?.nombre || 'General';
    acc[nombreTipo] = (acc[nombreTipo] || 0) + Number(g.monto || 0);
    return acc;
  }, {});

  const guardarGasto = async (event) => {
    event?.preventDefault();
    const montoNum = Number(monto);
    if (!fecha || !Number.isFinite(montoNum) || montoNum <= 0) {
      alert('Por favor completa al menos la fecha y el monto.');
      return;
    }
    if (montoNum > 100000000 || (monto.split('.')[1] || '').length > 2) {
      alert('El monto debe tener como máximo dos decimales y ser menor a S/ 100,000,000.');
      return;
    }
    if (descripcion.trim().length > 255) {
      alert('La descripción admite hasta 255 caracteres.');
      return;
    }
    const catId = categoriaSeleccionada || (categorias[0] && categorias[0].idCategoriaGasto);
    if (!catId) {
      alert('Por favor selecciona una categoría de gasto.');
      return;
    }

    const payload = {
      idCategoriaGasto: catId,
      monto: montoNum,
      fecha: fecha,
      descripcion: descripcion.trim() || '-',
    };

    setGuardando(true);
    try {
      if (editandoId) {
        const result = await actualizarGasto(editandoId, payload);
        if (result?.type === 'error') throw new Error(result.listMessage?.join(' ') || 'La actualización fue rechazada.');
        alert('Gasto actualizado correctamente.');
      } else {
        const result = await crearGasto(payload);
        if (result?.type === 'error' || !result?.idGasto) throw new Error(result?.listMessage?.join(' ') || 'El servidor no confirmó el gasto.');
        alert('Gasto registrado con éxito.');
      }
      setFecha(new Date().toISOString().split('T')[0]);
      setMonto('');
      setDescripcion('');
      setEditandoId(null);
      await cargarDatos();
    } catch (e) {
      alert('Error al guardar gasto: ' + e.message);
    } finally { setGuardando(false); }
  };

  const agregarTipo = async () => {
    const nombre = nombreCategoria.trim();
    if (nombre) {
      try {
        const nueva = await crearCategoriaGasto({ nombre, descripcion: `Categoría ${nombre}` });
        if (nueva?.type === 'error') throw new Error(nueva.listMessage?.join(' ') || 'No se pudo crear la categoría.');
        setCategoriaModal(false); setNombreCategoria('');
        await cargarDatos();
        if (nueva && nueva.idCategoriaGasto) {
          setCategoriaSeleccionada(nueva.idCategoriaGasto);
        }
      } catch (e) {
        alert('Error al crear categoría: ' + e.message);
      }
    }
  };

  const editarGasto = (gasto) => {
    setEditandoId(gasto.idGasto || gasto.id);
    setFecha(gasto.fecha ? String(gasto.fecha).slice(0, 10) : '');
    setCategoriaSeleccionada(gasto.categoriaGasto?.idCategoriaGasto || (categorias[0] && categorias[0].idCategoriaGasto));
    setMonto(String(gasto.monto || ''));
    setDescripcion(gasto.descripcion === '-' ? '' : (gasto.descripcion || ''));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEliminarGasto = async (idGasto) => {
    if (!window.confirm('¿Seguro que deseas eliminar este gasto?')) return;
    try {
      await eliminarGasto(idGasto);
      alert('Gasto eliminado.');
      cargarDatos();
    } catch (e) {
      alert('Error al eliminar gasto: ' + e.message);
    }
  };

  return (
    <div className="gastos-page">
      <div className="gastos-header">
        <h1>Gastos y Egresos</h1>
      </div>

      <section className="gastos-grid">
        <form className="gastos-card" onSubmit={guardarGasto}>
          <h3>Registrar Gasto</h3>

          <div className="form-row">
            <div className="form-field">
              <label>Fecha</label>
              <input type="date" value={fecha} onChange={e => setFecha(e.target.value)} required />
            </div>
            <div className="form-field tipo-field">
              <label>Categoría de Gasto</label>
              <div className="tipo-select-row">
                <select
                  value={categoriaSeleccionada}
                  onChange={e => setCategoriaSeleccionada(e.target.value)}
                  required
                >
                  {categorias.map(t => (
                    <option key={t.idCategoriaGasto} value={t.idCategoriaGasto}>
                      {t.nombre}
                    </option>
                  ))}
                </select>
                <button type="button" className="add-tipo-btn" title="Agregar categoría" onClick={() => setCategoriaModal(true)}>+</button>
              </div>
            </div>
          </div>

          <div className="form-row">
            <div className="form-field">
              <label>Monto S/</label>
              <input
                type="number"
                placeholder="0.00"
                min="0.01"
                step="0.01"
                value={monto}
                onChange={e => setMonto(e.target.value)}
                required
              />
            </div>
            <div className="form-field">
              <label>Descripción / Detalle</label>
              <input
                type="text"
                placeholder="Detalle del gasto"
                value={descripcion}
                onChange={e => setDescripcion(e.target.value)}
              />
            </div>
          </div>

          <button className="guardar-gasto-btn" type="submit" disabled={guardando}>
            {guardando ? 'Guardando…' : editandoId ? 'Actualizar Gasto' : 'Guardar Gasto'}
          </button>
        </form>

        <div className="gastos-card">
          <h3>Total de Egresos</h3>
          <p className="total-mes">S/ {totalMes.toFixed(2)}</p>
          <div className="desglose-tipo">
            {Object.entries(totalesPorTipo).map(([t, m]) => (
              <div className="desglose-item" key={t}>
                <span>{t}</span>
                <span className="desglose-monto">S/ {Number(m).toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {categoriaModal && <div className="modal-overlay"><form className="modal-card" onSubmit={e => { e.preventDefault(); agregarTipo(); }}><h2>Nueva categoría de gasto</h2><label>Nombre<input value={nombreCategoria} onChange={e => setNombreCategoria(e.target.value)} maxLength={100} required /></label><div className="form-actions"><button type="button" onClick={() => setCategoriaModal(false)}>Cancelar</button><button type="submit">Crear</button></div></form></div>}

      <section className="gastos-card historial-card">
        <h3>Historial de Gastos</h3>
        {cargando ? (
          <p style={{ padding: '20px', textAlign: 'center' }}>Cargando gastos...</p>
        ) : (
          <table className="gastos-table">
            <thead>
              <tr>
                <th>FECHA</th>
                <th>CATEGORÍA</th>
                <th>DESCRIPCIÓN</th>
                <th>MONTO</th>
                <th>ACCIONES</th>
              </tr>
            </thead>
            <tbody>
              {gastos.length === 0 ? (
                <tr>
                  <td colSpan={5} style={{ textAlign: 'center', padding: '20px', color: '#888' }}>
                    No hay gastos registrados.
                  </td>
                </tr>
              ) : (
                gastos.map(g => (
                  <tr key={g.idGasto || g.id}>
                    <td>{g.fecha ? String(g.fecha).slice(0, 10) : '-'}</td>
                    <td><span className="tipo-pill">{g.categoriaGasto?.nombre || 'General'}</span></td>
                    <td>{g.descripcion}</td>
                    <td className="monto-rojo">S/ {Number(g.monto || 0).toFixed(2)}</td>
                    <td>
                      <button className="accion-btn editar" onClick={() => editarGasto(g)}>Editar</button>
                      <button className="accion-btn eliminar" onClick={() => handleEliminarGasto(g.idGasto || g.id)}>Eliminar</button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </section>
    </div>
  );
}

export default Gastos;
