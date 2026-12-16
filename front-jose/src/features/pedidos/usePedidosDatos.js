import { useCallback, useEffect, useRef, useState } from 'react';
import { listarProductos } from '../../services/api/producto/apiproducto';
import { listarClientes } from '../../services/api/cliente/apicliente';
import { listarPedidos } from '../../services/api/pedido/apipedido';
import { listarVentas } from '../../services/api/venta/apiventa';
import { ESTADOS, normalizar, mensajeError, validarLista } from './pedidoUtils';
import { ordenarPedidosPorPrioridad } from './pedidoListas';

export default function usePedidosDatos({ esCocina, puedeGestionar, vista, setVista, bloqueoAccion }) {
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pedidosActivos, setPedidosActivos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [cargandoActivos, setCargandoActivos] = useState(false);
  const [errorCarga, setErrorCarga] = useState('');
  const [errorActivos, setErrorActivos] = useState('');
  const bloqueoCargaActivos = useRef(false);

  const cargarDatosIniciales = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');
    try {
      if (esCocina) {
        setClientes(validarLista(await listarClientes()));
        return;
      }
      const [respuestaProductos, respuestaClientes] = await Promise.all([
        listarProductos(), listarClientes(),
      ]);
      const listaProductos = validarLista(respuestaProductos);
      setProductos(listaProductos.filter(producto => {
        const estado = normalizar(producto.estado);
        return producto.estado === true || producto.estado === 1
          || estado === 'true' || estado === 'activo' || estado === '1';
      }));
      setClientes(validarLista(respuestaClientes));
    } catch (error) {
      setErrorCarga(mensajeError(error));
    } finally {
      setCargando(false);
    }
  }, [esCocina]);

  const cargarPedidosActivos = useCallback(async () => {
    if (bloqueoCargaActivos.current) return;
    bloqueoCargaActivos.current = true;
    setCargandoActivos(true);
    setErrorActivos('');
    try {
      const [datos, ventas] = await Promise.all([
        listarPedidos().then(validarLista),
        esCocina ? Promise.resolve([]) : listarVentas().then(validarLista),
      ]);
      const ventaPorPedido = new Map(ventas.map(venta => [String(venta.idPedido), venta]));
      const activos = datos.filter(pedido => Object.prototype.hasOwnProperty.call(ESTADOS, pedido.estado)
        && (!esCocina || ['Pendiente', 'En cocina'].includes(pedido.estado)))
        .map(pedido => {
          const venta = ventaPorPedido.get(String(pedido.idPedido));
          return { ...pedido, ventaId: venta?.idVenta || null,
            estadoPago: venta?.estadoPago || null,
            comprobanteDisponible: venta?.comprobanteDisponible };
        });
      const priorizados = ordenarPedidosPorPrioridad(activos, esCocina);
      setPedidosActivos(priorizados);
    } catch (error) {
      setErrorActivos(mensajeError(error));
    } finally {
      bloqueoCargaActivos.current = false;
      setCargandoActivos(false);
    }
  }, [esCocina]);

  useEffect(() => {
    if (!puedeGestionar) return;
    if (esCocina) setVista('activos');
    cargarDatosIniciales();
  }, [esCocina, puedeGestionar, cargarDatosIniciales, setVista]);

  useEffect(() => {
    if (vista !== 'activos' || !puedeGestionar) return undefined;
    cargarPedidosActivos();
    const actualizar = () => {
      if (!bloqueoAccion.current) cargarPedidosActivos();
    };
    window.addEventListener('focarela:pedidos-actualizados', actualizar);
    const intervalo = window.setInterval(() => {
      if (!document.hidden) actualizar();
    }, 300000);
    return () => {
      window.clearInterval(intervalo);
      window.removeEventListener('focarela:pedidos-actualizados', actualizar);
    };
  }, [vista, puedeGestionar, cargarPedidosActivos, bloqueoAccion]);

  return { productos, clientes, setClientes, pedidosActivos, setPedidosActivos,
    cargando, cargandoActivos, errorCarga, errorActivos, cargarDatosIniciales,
    cargarPedidosActivos, bloqueoCargaActivos };
}
