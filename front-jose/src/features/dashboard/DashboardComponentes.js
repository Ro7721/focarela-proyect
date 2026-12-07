import React from 'react';
import { estadoClase } from './dashboardUtils';
import StatusBadge from '../../components/ui/StatusBadge';

export function Icono({ nombre, size = 20 }) {
  const iconos = {
    ventas: <><path d="M12 2v20" /><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" /></>,
    pedidos: <><rect x="5" y="4" width="14" height="17" rx="2" /><path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4" /></>,
    reloj: <><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></>,
    grafico: <><path d="M3 3v18h18" /><path d="m7 15 5-5 4 3 5-7" /></>,
    actualizar: <><path d="M20 7v5h-5M4 17v-5h5" /><path d="M5 8a8 8 0 0 1 13-3l2 3M4 16l2 3a8 8 0 0 0 13-3" /></>,
    buscar: <><circle cx="10.5" cy="10.5" r="6.5" /><path d="m16 16 5 5" /></>,
    ver: <><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></>,
    check: <><circle cx="12" cy="12" r="9" /><path d="m8 12 3 3 5-6" /></>,
    alerta: <><circle cx="12" cy="12" r="9" /><path d="M12 7v6M12 17h.01" /></>,
    cerrar: <path d="m6 6 12 12M18 6 6 18" />,
    izquierda: <path d="m15 18-6-6 6-6" />,
    derecha: <path d="m9 18 6-6-6-6" />,
  };
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
    strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {iconos[nombre] || iconos.pedidos}
  </svg>;
}

export function EstadoPedido({ estado }) {
  return <StatusBadge className={`estado-badge ${estadoClase(estado)}`}>
    <span className="estado-dot" aria-hidden="true" />{estado || 'Sin estado'}
  </StatusBadge>;
}

export function EstadoVacio({ titulo, descripcion, icono = 'pedidos', children }) {
  return <div className="empty-state">
    <div className="empty-icon"><Icono nombre={icono} size={30} /></div>
    <strong>{titulo}</strong><p>{descripcion}</p>{children}
  </div>;
}
