import React, { useCallback, useEffect, useState } from 'react';
import api from '../../api/api';
import { listarComprobantes } from '../../api/comprobante/apicomprobante';
import './Comprobantes.css';

const soles = value => `S/ ${Number(value || 0).toFixed(2)}`;
const mensajeError = (e, fallback) => e.response?.status === 403
  ? 'El servidor rechazó el acceso a comprobantes (403). Se requiere ADMIN o CAJERO; si tu cuenta ya tiene ese rol, verifica que el backend esté actualizado.'
  : e.message || fallback;

function Comprobantes() {
  const [comprobantes, setComprobantes] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState('');
  const [abriendo, setAbriendo] = useState('');
  const [vistaPrevia, setVistaPrevia] = useState(null);

  useEffect(() => {
    if (!vistaPrevia) return undefined;
    return () => URL.revokeObjectURL(vistaPrevia.url);
  }, [vistaPrevia]);

  const cargar = useCallback(async () => {
    setCargando(true);
    setError('');
    try {
      const data = await listarComprobantes();
      setComprobantes(Array.isArray(data) ? data : []);
    } catch (e) { setError(mensajeError(e, 'No se pudieron cargar los comprobantes.')); }
    finally { setCargando(false); }
  }, []);

  useEffect(() => { cargar(); }, [cargar]);

  async function abrirComprobante(comprobante, descargar = false) {
    setAbriendo(comprobante.idComprobante);
    setError('');
    try {
      const result = await api.get(`/comprobante/${encodeURIComponent(comprobante.idComprobante)}/pdf${descargar ? '?descargar=true' : ''}`);
      const url = URL.createObjectURL(result.data);
      if (descargar) {
        const link = document.createElement('a');
        link.href = url;
        link.download = `${comprobante.numeroComprobante || 'comprobante'}.pdf`;
        link.click();
        window.setTimeout(() => URL.revokeObjectURL(url), 60_000);
      } else {
        setVistaPrevia({ url, numero: comprobante.numeroComprobante || 'Comprobante' });
      }
    } catch (e) { setError(mensajeError(e, 'No se pudo abrir el comprobante.')); }
    finally { setAbriendo(''); }
  }

  return <main className="main-content comprobantes-page">
    <header className="page-heading"><div><p className="eyebrow">VENTAS · DOCUMENTOS</p><h1>Comprobantes</h1><p>Consulta y descarga los comprobantes emitidos y pagados.</p></div><button type="button" onClick={cargar} disabled={cargando}>{cargando ? 'Actualizando…' : 'Actualizar'}</button></header>
    {error && <div className="form-alert" role="alert">{error}</div>}
    <section className="card"><div className="table-scroll"><table className="pedidos-table"><thead><tr><th>NÚMERO</th><th>TIPO</th><th>CLIENTE</th><th>EMISIÓN</th><th>TOTAL</th><th>DOCUMENTO</th></tr></thead>
      <tbody>{cargando ? <tr><td colSpan="6">Cargando comprobantes…</td></tr> : comprobantes.length === 0 ? <tr><td colSpan="6">Todavía no hay comprobantes emitidos.</td></tr> : comprobantes.map(doc => <tr key={doc.idComprobante}><td><strong>{doc.numeroComprobante || 'Número no disponible'}</strong></td><td>{doc.tipoComprobante || '—'}</td><td>{doc.nombreCliente || 'Cliente'}</td><td>{doc.fechaEmision ? new Date(doc.fechaEmision).toLocaleDateString('es-PE') : '—'}</td><td>{soles(doc.total)}</td><td><button type="button" onClick={() => abrirComprobante(doc)} disabled={Boolean(abriendo)}>{abriendo === doc.idComprobante ? 'Abriendo…' : 'Ver PDF'}</button>{' '}<button type="button" onClick={() => abrirComprobante(doc, true)} disabled={Boolean(abriendo)}>Descargar</button></td></tr>)}</tbody>
    </table></div></section>
    {vistaPrevia && <div className="comprobante-preview-backdrop" onMouseDown={() => setVistaPrevia(null)}>
      <section className="comprobante-preview" role="dialog" aria-modal="true" aria-labelledby="comprobante-preview-title" onMouseDown={e => e.stopPropagation()}>
        <header><h2 id="comprobante-preview-title">{vistaPrevia.numero}</h2><button type="button" aria-label="Cerrar comprobante" onClick={() => setVistaPrevia(null)}>×</button></header>
        <iframe title={`Vista previa de ${vistaPrevia.numero}`} src={vistaPrevia.url} />
      </section>
    </div>}
  </main>;
}

export default Comprobantes;
