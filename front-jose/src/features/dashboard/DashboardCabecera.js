import React from 'react';
import Button from '../../components/ui/Button';
import StatusBadge from '../../components/ui/StatusBadge';
import { Icono } from './DashboardComponentes';

export function DashboardEncabezado({ puedeVerVentas, cargando, errores, ultimaActualizacion, cargar }) {
  const tieneErrores = Boolean(errores.pedidos || errores.ventas || errores.clientes);
  const hora = ultimaActualizacion?.toLocaleTimeString('es-PE', {
    timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: false,
  });
  return <header className="dashboard-heading">
    <div>
      <p className="eyebrow">RESUMEN OPERATIVO</p>
      <h2>Resumen del negocio</h2>
      <p>Consulta los pedidos{puedeVerVentas ? ' y las ventas' : ''} de FOCARELA.</p>
      <div className="dashboard-update-info" role="status">
        <span className={`connection-dot ${cargando ? 'loading' : tieneErrores ? 'warning' : 'connected'}`} aria-hidden="true" />
        {cargando ? 'Actualizando información...' : tieneErrores ? 'Información parcialmente disponible'
          : hora ? `Última actualización: ${hora}` : 'Sin actualizar'}
      </div>
    </div>
    <Button type="button" className="refresh-button" onClick={cargar} disabled={cargando}>
      <span className={cargando ? 'dashboard-spin' : ''}><Icono nombre="actualizar" size={18} /></span>
      {cargando ? 'Actualizando...' : 'Actualizar datos'}
    </Button>
  </header>;
}

export function DashboardErrores({ errores, cargar, cargando }) {
  if (!errores.pedidos && !errores.ventas && !errores.clientes) return null;
  return <div className="dashboard-alert" role="alert">
    <Icono nombre="alerta" size={23} />
    <div className="dashboard-alert-content">
      <strong>No se pudo actualizar toda la información</strong>
      {errores.pedidos && <p>Pedidos: {errores.pedidos}</p>}
      {errores.ventas && <p>Ventas: {errores.ventas}</p>}
      {errores.clientes && <p>{errores.clientes}</p>}
      <p>Los datos anteriores, si están disponibles, se conservan hasta la próxima actualización.</p>
    </div>
    <Button type="button" className="dashboard-secondary-button" onClick={cargar} disabled={cargando}>Reintentar</Button>
  </div>;
}

export function DashboardEstadisticas({ stats, cargando }) {
  return <section className="stats-grid" aria-label="Indicadores del negocio" aria-busy={cargando}>
    {stats.map(stat => <article className="stat-card" key={stat.label}>
      <div className="stat-top"><div className="stat-text">
        <span className="stat-label">{stat.label}</span><strong className="stat-value">{stat.value}</strong>
      </div><div className={`stat-icon ${stat.badgeType}`}><Icono nombre={stat.icon} size={23} /></div></div>
      <StatusBadge className={`badge badge-${stat.desactualizado ? 'orange' : stat.badgeType}`}>
        {stat.desactualizado ? 'Datos sin actualizar' : stat.badge}
      </StatusBadge>
    </article>)}
  </section>;
}
