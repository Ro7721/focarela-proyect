import { useCallback } from 'react';
import { obtenerComprobantePorVenta } from '../../services/api/comprobante/apicomprobante';
import { formatoOrden, mensajeError, validarRespuesta } from './pedidoUtils';
import { registrarPedidoYVenta } from './pedidoRegistroServicio';

export default function usePedidoRegistro({
  bloqueoRegistro, validarPedido, formulario, clienteNuevo, usuarioId, carrito,
  totalCentimos, nombreClienteActual, setClientes, cambiarCampo, setEnviando,
  setModal, setMensaje, setComprobanteActivo, setPedidoRegistrado,
  limpiarPedido, notificarActualizacion, avisar, setRequiereRevision,
}) {
  return useCallback(async function registrarPedido() {
    if (bloqueoRegistro.current || !validarPedido()) return;
    bloqueoRegistro.current = true;
    setEnviando(true);
    setModal(null);
    setMensaje(null);
    setComprobanteActivo(null);
    let pedidoGuardado = null;
    let solicitudEnviada = false;

    try {
      const resultado = await registrarPedidoYVenta({
        formulario, clienteIdInicial: formulario.idCliente, clienteNuevo,
        usuarioId, carrito, totalCentimos, nombreClienteActual,
        alEnviarSolicitud: () => { solicitudEnviada = true; },
        alGuardarPedido: pedido => { pedidoGuardado = pedido; },
        alCrearCliente: (cliente, clienteId) => {
          setClientes(anterior => [...anterior, {
            ...cliente,
            nombre: cliente.nombre || formulario.nombreClienteNuevo.trim(),
          }]);
          cambiarCampo('idCliente', clienteId);
        },
      });
      const { pedido, idVenta, totalBackend } = resultado;
      pedidoGuardado = pedido;
      setPedidoRegistrado({ ...pedido, idVenta, total: totalBackend });
      limpiarPedido();
      notificarActualizacion();

      try {
        const documento = validarRespuesta(await obtenerComprobantePorVenta(idVenta));
        if (!documento?.idComprobante) throw new Error('Comprobante no disponible.');
        setComprobanteActivo({ ...documento, numOrden: pedido.numOrden });
      } catch (_error) {
        avisar('El pedido y el pago fueron registrados. Consulta el comprobante desde Caja o Comprobantes.', 'advertencia');
      }
      setModal('exito');
    } catch (error) {
      const pedidoRegistrado = pedidoGuardado || error?.pedidoGuardado;
      const envioIniciado = solicitudEnviada || error?.solicitudEnviada;
      if (pedidoRegistrado) {
        limpiarPedido();
        notificarActualizacion();
        setRequiereRevision(true);
        avisar(`${formatoOrden(pedidoRegistrado.numOrden)} registrado. El cobro requiere revisión en Caja. ${mensajeError(error)}`, 'advertencia');
      } else if (envioIniciado) {
        setRequiereRevision(true);
        avisar(`No se pudo confirmar si el pedido fue registrado. Revisa Pedidos activos y Caja antes de reenviarlo. ${mensajeError(error)}`, 'advertencia');
      } else avisar(mensajeError(error));
    } finally {
      bloqueoRegistro.current = false;
      setEnviando(false);
    }
  }, [
    bloqueoRegistro, validarPedido, setEnviando, setModal, setMensaje,
    setComprobanteActivo, formulario, clienteNuevo, usuarioId, carrito,
    totalCentimos, nombreClienteActual, setClientes, cambiarCampo,
    setPedidoRegistrado, limpiarPedido, notificarActualizacion, avisar,
    setRequiereRevision,
  ]);
}
