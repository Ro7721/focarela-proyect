import React from 'react';
import { soles } from './cajaFormato';
import { sumarMontos } from './cajaCalculos';
import DataTable from '../../components/ui/DataTable';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';

export default function CajaMovimientos({
  ventasCargadas, ventasHoy, movimientos, movimientosFiltrados, cargando,
  busqueda, setBusqueda, filtroMetodo, setFiltroMetodo, metodos,
}) {
  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroMetodo('todos');
  };

  return (
    <section className="caja-card caja-movimientos">
      <div className="caja-card-heading caja-heading-row">
        <div><h3>Ventas pagadas de hoy</h3><p>Consulta los ingresos registrados durante el día.</p></div>
        <span className="caja-contador">{ventasCargadas ? `${ventasHoy} ventas` : 'Sin verificar'}</span>
      </div>
      <div className="caja-filtros">
        <div className="caja-field">
          <label htmlFor="caja-busqueda">Buscar movimiento</label>
          <Input id="caja-busqueda" type="search" placeholder="N° 7, PED-007, cliente o fecha..." value={busqueda} onChange={evento => setBusqueda(evento.target.value)} />
        </div>
        <div className="caja-field">
          <label htmlFor="caja-metodo">Medio de pago</label>
          <select id="caja-metodo" value={filtroMetodo} onChange={evento => setFiltroMetodo(evento.target.value)}>
            <option value="todos">Todos los medios</option>
            {metodos.map(metodo => <option key={metodo.nombre} value={metodo.nombre}>{metodo.nombre}</option>)}
          </select>
        </div>
        <Button type="button" className="caja-btn caja-btn-secondary" onClick={limpiarFiltros} disabled={!busqueda && filtroMetodo === 'todos'}>
          Limpiar filtros
        </Button>
      </div>
      {!ventasCargadas ? (
        <div className="caja-empty" role="status">
          <strong>{cargando ? 'Cargando movimientos...' : 'Movimientos no disponibles'}</strong>
          <p>{cargando ? 'Obteniendo información del servidor.' : 'Actualiza los datos para volver a consultar.'}</p>
        </div>
      ) : (
        <>
          <div className="caja-table-scroll" role="region" aria-label="Ventas pagadas del día" tabIndex={0}>
            <DataTable className="movimientos-table">
              <thead><tr><th scope="col">HORA</th><th scope="col">PEDIDO</th><th scope="col">CONCEPTO</th><th scope="col">MEDIO DE PAGO</th><th scope="col">INGRESO</th></tr></thead>
              <tbody>
                {movimientosFiltrados.length === 0 ? (
                  <tr><td colSpan={5} className="sin-movimientos">
                    <strong>{movimientos.length === 0 ? 'No hay ventas pagadas hoy' : 'No se encontraron resultados'}</strong>
                    <p>{movimientos.length === 0 ? 'Las ventas pagadas aparecerán aquí.' : 'Prueba con otro término o cambia los filtros.'}</p>
                  </td></tr>
                ) : movimientosFiltrados.map(movimiento => (
                  <tr key={movimiento.id}>
                    <td>{movimiento.hora}</td>
                    <td><strong className="caja-pedido">{movimiento.numeroPedido}</strong></td>
                    <td>{movimiento.concepto}</td>
                    <td><span className="caja-metodo-pill">{movimiento.metodo}</span></td>
                    <td className="caja-importe verde">{soles(movimiento.monto)}</td>
                  </tr>
                ))}
              </tbody>
            </DataTable>
          </div>
          <footer className="caja-table-footer">
            <span aria-live="polite">Mostrando {movimientosFiltrados.length} de {movimientos.length} ventas</span>
            <strong>Total mostrado: {soles(sumarMontos(movimientosFiltrados.map(movimiento => movimiento.monto)))}</strong>
          </footer>
          <p className="caja-ayuda">El símbolo — indica que la hora de la venta no está disponible.</p>
        </>
      )}
    </section>
  );
}
