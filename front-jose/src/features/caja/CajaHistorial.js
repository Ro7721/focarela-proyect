import React from 'react';
import DataTable from '../../components/ui/DataTable';
import { formatoFecha, soles } from './cajaFormato';
import { estaCerrada } from './cajaCalculos';

export default function CajaHistorial({ cierresCargados, cierresHistoricos, cargando }) {
  return (
    <section className="caja-card caja-historial">
      <div className="caja-card-heading caja-heading-row">
        <div>
          <h3>Historial de cierres de caja</h3>
          <p>Consulta los balances diarios registrados.</p>
        </div>
        <span className="caja-contador">
          {cierresCargados ? `${cierresHistoricos.length} registros` : 'Sin verificar'}
        </span>
      </div>
      {!cierresCargados ? (
        <div className="caja-empty">{cargando ? 'Cargando historial...' : 'Historial no disponible.'}</div>
      ) : (
        <div className="caja-table-scroll" role="region" aria-label="Historial de cierres" tabIndex={0}>
          <DataTable className="movimientos-table">
            <thead>
              <tr>
                <th scope="col">FECHA</th>
                <th scope="col">INGRESOS</th>
                <th scope="col">EGRESOS</th>
                <th scope="col">SALDO NETO</th>
                <th scope="col">ESTADO</th>
              </tr>
            </thead>
            <tbody>
              {cierresHistoricos.length === 0 ? (
                <tr>
                  <td colSpan={5} className="sin-movimientos">
                    <strong>No hay cierres registrados</strong>
                    <p>Los cierres diarios aparecerán aquí.</p>
                  </td>
                </tr>
              ) : cierresHistoricos.map(caja => (
                <tr key={caja.idCaja}>
                  <td>{formatoFecha(caja.fecha)}</td>
                  <td className="caja-importe verde">{soles(caja.totalIngresos)}</td>
                  <td className="caja-importe rojo">{soles(caja.totalEgresos)}</td>
                  <td className={`caja-importe ${caja.saldoFinal == null ? '' : Number(caja.saldoFinal) < 0 ? 'rojo' : 'verde'}`}>
                    {soles(caja.saldoFinal)}
                  </td>
                  <td>
                    <span className={`caja-estado ${estaCerrada(caja) ? 'cerrado' : 'pendiente'}`}>
                      {estaCerrada(caja) ? 'Cerrado' : 'Abierto'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </DataTable>
        </div>
      )}
    </section>
  );
}
