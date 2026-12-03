import React, { useCallback, useEffect, useState } from 'react';
import './Caja.css';
import { listarCajas, crearCaja } from '../../api/caja/apicaja';
import { listarVentas } from '../../api/venta/apiventa';
import { listarGastos } from '../../api/gasto/apigasto';
import { useAuth } from '../../context/AuthContext';

function calcularMetodos(movimientos) {
  const metodos = [
    { nombre: 'Efectivo', monto: 0 },
    { nombre: 'Yape/Plin', monto: 0 },
    { nombre: 'Tarjeta', monto: 0 },
  ];
  movimientos.forEach(m => {
    const met = m.metodo || 'Efectivo';
    const encontrado = metodos.find(mt => mt.nombre.toLowerCase() === met.toLowerCase());
    if (encontrado) {
      encontrado.monto += Number(m.monto || 0);
    } else {
      metodos.push({ nombre: met, monto: Number(m.monto || 0) });
    }
  });
  return metodos;
}

function fechaLocalKey(fecha = new Date()) {
  return `${fecha.getFullYear()}-${String(fecha.getMonth() + 1).padStart(2, '0')}-${String(fecha.getDate()).padStart(2, '0')}`;
}

function fechaVentaKey(valor) {
  if (!valor) return '';
  if (Array.isArray(valor)) return `${valor[0]}-${String(valor[1]).padStart(2, '0')}-${String(valor[2]).padStart(2, '0')}`;
  return String(valor).slice(0, 10);
}

function Caja() {
  const { usuario } = useAuth();
  const [movimientos, setMovimientos] = useState([]);
  const [cierresHistoricos, setCierresHistoricos] = useState([]);
  const [totalGastosHoy, setTotalGastosHoy] = useState(0);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setError('');
    const hoyStr = fechaLocalKey();

    try {
      const [ventasBackend, cajasBackend] = await Promise.all([
        listarVentas(),
        listarCajas(),
      ]);
      let gastosBackend = [];
      if (usuario?.rol?.toUpperCase().includes('ADMIN')) gastosBackend = await listarGastos();
      const todasVentas = Array.isArray(ventasBackend) ? ventasBackend : [];

      // Filtrar pedidos de hoy
      const ventasDeHoy = todasVentas.filter(v => {
        if (!v.fechaVenta) return false;
        return fechaVentaKey(v.fechaVenta) === hoyStr;
      });

      // Mapear a movimientos
      const movs = ventasDeHoy.filter(v => String(v.estadoPago || '').toUpperCase() === 'PAGADO').map((v) => {
        const concepto = `Venta ${v.idVenta}`;
        const hora = new Date(v.fechaVenta).toLocaleTimeString('es-PE');
        return {
          id: v.idVenta,
          hora,
          concepto,
          metodo: v.metodoPago || '—',
          monto: Number(v.total || 0),
        };
      });
      setMovimientos(movs);

      // Calcular egresos de hoy
      const egresosHoy = (Array.isArray(gastosBackend) ? gastosBackend : [])
        .filter(g => g.fecha && fechaVentaKey(g.fecha) === hoyStr)
        .reduce((sum, g) => sum + Number(g.monto || 0), 0);
      setTotalGastosHoy(egresosHoy);

      setCierresHistoricos(Array.isArray(cajasBackend) ? cajasBackend : []);
    } catch (err) {
      setError(err.message || 'No se pudieron cargar los ingresos de caja.');
      console.error('Error cargando datos de caja:', err);
    } finally {
      setCargando(false);
    }
  }, [usuario?.rol]);

  useEffect(() => {
    cargarDatos();
    window.addEventListener('focarela:pedidos-actualizados', cargarDatos);
    window.addEventListener('focarela:ventas-actualizadas', cargarDatos);
    return () => {
      window.removeEventListener('focarela:pedidos-actualizados', cargarDatos);
      window.removeEventListener('focarela:ventas-actualizadas', cargarDatos);
    };
  }, [cargarDatos]);

  const metodos = calcularMetodos(movimientos);
  const ingresosHoy = movimientos.reduce((sum, m) => sum + Number(m.monto || 0), 0);
  const pedidosHoy = movimientos.length;
  const ticketPromedio = pedidosHoy > 0 ? ingresosHoy / pedidosHoy : 0;
  const saldoFinal = ingresosHoy - totalGastosHoy;

  const cerrarCaja = async () => {
    if (movimientos.length === 0) {
      alert('No hay movimientos registrados para cerrar caja hoy.');
      return;
    }

    try {
      const respuesta = await crearCaja({
        idUsuario: usuario?.idUsuario,
        fecha: new Date().toISOString().split('T')[0],
        totalIngresos: ingresosHoy,
        totalEgresos: totalGastosHoy,
        saldoFinal: saldoFinal,
        estado: true,
      });
      if (respuesta?.type === 'error' || !respuesta?.idCaja) throw new Error(respuesta?.listMessage?.join(' ') || 'El backend no confirmó el cierre de caja.');

      alert(
        `Cierre de Caja Diario Completado\n\nIngresos: S/ ${ingresosHoy.toFixed(2)}\nEgresos: S/ ${totalGastosHoy.toFixed(2)}\nSaldo Neto: S/ ${saldoFinal.toFixed(2)}\nTotal Pedidos: ${pedidosHoy}`
      );
      await cargarDatos();
    } catch (err) {
      alert('Error al guardar el cierre de caja: ' + err.message);
    }
  };

  return (
    <div className="caja-page">
      <div className="caja-header">
        <h1>Control de Caja</h1>
        <button type="button" className="caja-refresh" onClick={cargarDatos} disabled={cargando}>{cargando ? 'Actualizando…' : 'Actualizar'}</button>
      </div>
      {error && <div className="caja-alert" role="alert">{error} <button type="button" onClick={cargarDatos}>Reintentar</button></div>}

      <section className="caja-stats">
        <div className="caja-stat-card">
          <p className="caja-stat-label">Ingresos de Hoy</p>
          <p className="caja-stat-value verde">S/ {ingresosHoy.toFixed(2)}</p>
          <span className="caja-stat-sub">{movimientos.length} ventas</span>
        </div>
        <div className="caja-stat-card">
          <p className="caja-stat-label">Pedidos Atendidos</p>
          <p className="caja-stat-value">{pedidosHoy}</p>
        </div>
        <div className="caja-stat-card">
          <p className="caja-stat-label">Ticket Promedio</p>
          <p className="caja-stat-value">S/ {ticketPromedio.toFixed(2)}</p>
        </div>
        <div className="caja-stat-card">
          <p className="caja-stat-label">Saldo Neto del Día</p>
          <p className="caja-stat-value">S/ {saldoFinal.toFixed(2)}</p>
        </div>
      </section>

      <section className="caja-grid">
        <div className="caja-card">
          <h3>Desglose por Medio de Pago</h3>
          <div className="metodo-lista">
            {metodos.map(m => (
              <div className="metodo-item" key={m.nombre}>
                <span>{m.nombre}</span>
                <span>S/ {m.monto.toFixed(2)}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="caja-card">
          <h3>Operaciones de Caja</h3>
          <button className="cierre-btn" onClick={cerrarCaja}>
            💰 Realizar Cierre de Caja Diario
          </button>
          <p className="cierre-nota">
            Registra el balance final y genera el reporte histórico del día.
          </p>
        </div>
      </section>

      <section className="caja-card">
        <h3>Movimientos de Hoy (En tiempo real)</h3>
        {cargando ? (
          <p style={{ padding: '20px', textAlign: 'center' }}>Cargando movimientos...</p>
        ) : (
          <table className="movimientos-table">
            <thead>
              <tr>
                <th>HORA</th>
                <th>PEDIDO #</th>
                <th>CONCEPTO</th>
                <th>MÉTODO</th>
                <th>INGRESO</th>
              </tr>
            </thead>
            <tbody>
              {movimientos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="sin-movimientos">
                    Aún no hay movimientos registrados hoy.
                  </td>
                </tr>
              ) : (
                movimientos.map((m, i) => (
                  <tr key={i}>
                    <td>{m.hora}</td>
                    <td>{m.id || i + 1}</td>
                    <td>{m.concepto}</td>
                    <td>{m.metodo}</td>
                    <td>S/ {Number(m.monto || 0).toFixed(2)}</td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
      </section>

      {cierresHistoricos.length > 0 && (
        <section className="caja-card" style={{ marginTop: '20px' }}>
          <h3>Historial de Cierres de Caja</h3>
          <table className="movimientos-table">
            <thead>
              <tr>
                <th>FECHA</th>
                <th>INGRESOS</th>
                <th>EGRESOS</th>
                <th>SALDO FINAL</th>
                <th>ESTADO</th>
              </tr>
            </thead>
            <tbody>
              {cierresHistoricos.map(c => (
                <tr key={c.idCaja}>
                  <td>{c.fecha ? String(c.fecha).slice(0, 10) : '-'}</td>
                  <td>S/ {Number(c.totalIngresos || 0).toFixed(2)}</td>
                  <td>S/ {Number(c.totalEgresos || 0).toFixed(2)}</td>
                  <td style={{ fontWeight: 'bold', color: '#2e7d32' }}>
                    S/ {Number(c.saldoFinal || 0).toFixed(2)}
                  </td>
                  <td>{c.estado ? 'Cerrado' : 'Abierto'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}
    </div>
  );
}

export default Caja;
