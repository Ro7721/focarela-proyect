import React from 'react';
import { soles } from './cajaFormato';

export default function CajaMediosPago({ ventasCargadas, cargando, metodos, ingresosHoy }) {
  return (
    <article className="caja-card">
      <div className="caja-card-heading">
        <h3>Ingresos por medio de pago</h3>
        <p>Distribución de las ventas pagadas.</p>
      </div>
      {!ventasCargadas ? (
        <p className="caja-empty">{cargando ? 'Cargando medios de pago...' : 'Información no disponible.'}</p>
      ) : (
        <div className="metodo-lista">
          {metodos.map(metodo => {
            const porcentaje = ingresosHoy > 0 ? metodo.monto / ingresosHoy * 100 : 0;
            return (
              <div className="metodo-item" key={metodo.nombre}>
                <div className="metodo-info">
                  <span>{metodo.nombre}</span>
                  <strong>{soles(metodo.monto)}</strong>
                </div>
                <div
                  className="metodo-barra"
                  role="progressbar"
                  aria-label={metodo.nombre}
                  aria-valuemin={0}
                  aria-valuemax={100}
                  aria-valuenow={Math.round(porcentaje)}
                >
                  <div className="metodo-progreso" style={{ width: `${porcentaje}%` }} />
                </div>
                <small className="metodo-porcentaje">{porcentaje.toFixed(1)}% de los ingresos</small>
              </div>
            );
          })}
          <div className="metodo-total">
            <span>Total de ingresos</span>
            <strong>{soles(ingresosHoy)}</strong>
          </div>
        </div>
      )}
    </article>
  );
}
