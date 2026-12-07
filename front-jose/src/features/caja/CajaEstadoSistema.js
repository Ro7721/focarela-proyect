import React from 'react';
import Button from '../../components/ui/Button';

export default function CajaEstadoSistema({
  fecha,
  cargarDatos,
  cargando,
  cerrando,
  hayErrores,
  ultimaActualizacion,
  mensaje,
  setMensaje,
  errorVentas,
  errorGastos,
  errorCierres,
}) {
  return (
    <>
      <header className="caja-header">
        <div>
          <span className="caja-eyebrow">GESTIÓN FINANCIERA</span>
          <h1>Control de caja</h1>
          <p>Consulta los ingresos, egresos y cierres diarios de FOCARELA.</p>
          <span className="caja-fecha">{fecha}</span>
        </div>
        <Button
          type="button"
          className="caja-btn caja-btn-secondary"
          onClick={cargarDatos}
          disabled={cargando || cerrando}
        >
          <span aria-hidden="true">↻</span>
          {cargando ? 'Actualizando...' : 'Actualizar datos'}
        </Button>
      </header>

      <div className="caja-update" role="status">
        <span
          className={`caja-dot ${cargando ? 'cargando' : hayErrores ? 'advertencia' : 'conectado'}`}
          aria-hidden="true"
        />
        {cargando
          ? 'Consultando información del servidor...'
          : hayErrores
            ? 'Información parcialmente disponible'
            : ultimaActualizacion
              ? `Última consulta: ${ultimaActualizacion.toLocaleTimeString('es-PE', {
                  timeZone: 'America/Lima', hour: '2-digit', minute: '2-digit',
                  second: '2-digit', hour12: false,
                })}`
              : 'Sin actualizar'}
      </div>

      {mensaje && (
        <div className={`caja-alert ${mensaje.tipo}`} role={mensaje.tipo === 'error' ? 'alert' : 'status'}>
          <div>
            <strong>{mensaje.tipo === 'exito' ? 'Operación completada' : 'Revisa la operación'}</strong>
            <p>{mensaje.texto}</p>
          </div>
          <Button
            type="button"
            className="caja-alert-close"
            onClick={() => setMensaje(null)}
            aria-label="Cerrar mensaje"
          >
            ×
          </Button>
        </div>
      )}

      {hayErrores && (
        <div className="caja-alert error" role="alert">
          <div>
            <strong>No se pudo actualizar toda la información</strong>
            {errorVentas && <p>Ventas: {errorVentas}</p>}
            {errorGastos && <p>Egresos: {errorGastos}</p>}
            {errorCierres && <p>Cierres: {errorCierres}</p>}
            <p>El cierre permanece deshabilitado hasta verificar todos los datos.</p>
          </div>
          <Button
            type="button"
            className="caja-btn caja-btn-secondary"
            onClick={cargarDatos}
            disabled={cargando || cerrando}
          >
            Reintentar
          </Button>
        </div>
      )}
    </>
  );
}
