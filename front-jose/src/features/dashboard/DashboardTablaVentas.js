import React from 'react';
import { soles } from './dashboardUtils';
import DataTable from '../../components/ui/DataTable';

export default function DashboardTablaVentas({ ventasPorDia }) {
  return <details className="chart-details">
    <summary>Consultar importes por día</summary>
    <div className="chart-table-scroll" role="region" aria-label="Importes de ventas por día" tabIndex={0}>
      <DataTable className="chart-data-table">
        <thead><tr><th scope="col">Fecha</th><th scope="col">Ventas</th></tr></thead>
        <tbody>{ventasPorDia.map(dia => <tr key={dia.fecha}>
          <td>{dia.dia}</td><td>{soles(dia.ventas)}</td>
        </tr>)}</tbody>
      </DataTable>
    </div>
  </details>;
}
