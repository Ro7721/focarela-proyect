import { useEffect, useRef, useState } from 'react';
import { fechaLima } from './cajaFormato';
import { mensajeError } from './cajaMensajes';
import { verificarYRegistrarCierre } from './cajaCierreService';

export default function useCierreCaja({
  puedeCerrar, hoy, usuarioId, cargarDatos, ingresosHoy, totalGastosHoy,
  ventasHoy, setMensaje, setCierresCargados, bloqueoCierre, cerrando, setCerrando,
}) {
  const [confirmarCierre, setConfirmarCierre] = useState(false);
  const modalRef = useRef(null);

  useEffect(() => {
    if (!confirmarCierre) return undefined;
    const modal = modalRef.current;
    const elementoAnterior = document.activeElement;
    if (!modal) return undefined;
    modal.showModal();
    return () => {
      if (modal.open) modal.close();
      if (elementoAnterior?.isConnected) elementoAnterior.focus();
    };
  }, [confirmarCierre]);

  const cerrarCaja = async () => {
    if (!puedeCerrar || bloqueoCierre.current) return;
    if (fechaLima() !== hoy) {
      setConfirmarCierre(false);
      setMensaje({ tipo: 'error', texto: 'La fecha ha cambiado. Actualiza los datos antes de cerrar la caja.' });
      await cargarDatos();
      return;
    }
    bloqueoCierre.current = true;
    setCerrando(true);
    setMensaje(null);
    try {
      const resultado = await verificarYRegistrarCierre({ hoy, usuarioId, ingresosHoy, totalGastosHoy, ventasHoy });
      if (resultado.tipo === 'caja_existente') {
        setConfirmarCierre(false);
        setMensaje({ tipo: 'error', texto: 'La caja de hoy ya fue cerrada.' });
        await cargarDatos();
        return;
      }
      if (resultado.tipo === 'datos_cambiados') {
        setConfirmarCierre(false);
        setMensaje({ tipo: 'error', texto: 'Los movimientos han cambiado. Revisa los nuevos importes antes de confirmar el cierre.' });
        await cargarDatos();
        return;
      }
      setConfirmarCierre(false);
      setCierresCargados(false);
      setMensaje({ tipo: 'exito', texto: 'El cierre de caja diario se registró correctamente.' });
      await cargarDatos();
    } catch (error) {
      setConfirmarCierre(false);
      setMensaje({
        tipo: 'error',
        texto: `No se pudo confirmar el cierre. ${mensajeError(error)} Verifica el historial antes de volver a intentarlo.`,
      });
      setCierresCargados(false);
      await cargarDatos();
    } finally {
      bloqueoCierre.current = false;
      setCerrando(false);
    }
  };

  return { confirmarCierre, setConfirmarCierre, modalRef, cerrarCaja };
}
