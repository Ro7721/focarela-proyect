import React, { useEffect, useState } from 'react';
import api from '../../api/axiosClient';
import { listarVentas } from '../../api/venta/apiventa';

function Comprobantes() {
  const [ventas, setVentas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');

  async function cargar() {
    setCargando(true);
    setError('');
    try { setVentas(await listarVentas()); }
    catch (e) { setError(e.message); }
    finally { setCargando(false); }
  }

  useEffect(() => { cargar(); }, []);

  async function abrirComprobante(idVenta, descargar = false) {
    try {
      const { data } = await api.get(`/comprobante/venta/${encodeURIComponent(idVenta)}`);
      const id = data?.idComprobante;
      if (!id) throw new Error('Esta venta todavía no tiene un comprobante emitido.');
      const result = await api.get(`/comprobante/${encodeURIComponent(id)}/pdf${descargar ? '?descargar=true' : ''}`);
      const url = URL.createObjectURL(result.data);
      const link = document.createElement('a');
      link.href = url;
      link.target = descargar ? '_self' : '_blank';
      if (descargar) link.download = `${data.numeroComprobante || 'comprobante'}.pdf`;
      link.rel = 'noopener';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
    } catch (e) { setError(e.message); }
  }

  return <main className="main-content">
    <header className="page-heading"><div><p className="eyebrow">VENTAS</p><h1>Comprobantes</h1><p>Consulta y descarga los documentos PDF emitidos por el backend.</p></div><button type="button" onClick={cargar}>Actualizar</button></header>
    {error && <div className="form-alert" role="alert">{error}</div>}
    <section className="card"><div className="table-scroll"><table className="pedidos-table"><thead><tr><th>VENTA</th><th>FECHA</th><th>TOTAL</th><th>PAGO</th><th>ESTADO</th><th>DOCUMENTO</th></tr></thead>
      <tbody>{cargando ? <tr><td colSpan="6">Cargando ventas…</td></tr> : ventas.length === 0 ? <tr><td colSpan="6">No hay ventas registradas.</td></tr> : ventas.map(venta => <tr key={venta.idVenta}><td>{venta.idVenta}</td><td>{venta.fechaVenta ? new Date(venta.fechaVenta).toLocaleDateString('es-PE') : '—'}</td><td>S/ {Number(venta.total || 0).toFixed(2)}</td><td>{venta.metodoPago || '—'}</td><td>{venta.estadoPago || '—'}</td><td><button type="button" onClick={() => abrirComprobante(venta.idVenta)}>Ver PDF</button> <button type="button" onClick={() => abrirComprobante(venta.idVenta, true)}>Descargar</button></td></tr>)}</tbody>
    </table></div></section>
  </main>;
}

export default Comprobantes;
