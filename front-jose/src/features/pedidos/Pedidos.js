import { useAvisoResultado } from '../../context/NotificacionesContext';
import React, {
  useState,
  useCallback,
  useRef
} from 'react';

import './Pedidos.css';

import {
  actualizarPedido
} from '../../services/api/pedido/apipedido';

import { useAuth } from '../../context/AuthContext';
import usePedidosStream from '../../hooks/usePedidosStream';
import { ESTADOS, FORMULARIO_INICIAL, normalizar, formatoOrden, soles, mensajeError, validarRespuesta } from './pedidoUtils';
import { consultarComprobantePedido, obtenerPdfComprobante } from './comprobanteServicio';
import ModalConfirmacionPedido from './ModalConfirmacionPedido';
import ModalVistaPreviaPedido from './ModalVistaPreviaPedido';
import ModalPedidoExitoso from './ModalPedidoExitoso';
import ModalComprobante from './ModalComprobante';
import ModalCobroPedido from './ModalCobroPedido';
import ModalConfirmacionEntrega from './ModalConfirmacionEntrega';
import PedidosListaActivos from './PedidosListaActivos';
import CatalogoProductos from './CatalogoProductos';
import { filtrarProductos, filtrarPedidosActivos } from './pedidoListas';
import usePedidosDatos from './usePedidosDatos';
import usePedidoRegistro from './usePedidoRegistro';
import { registrarPagoPedido, recuperarComprobantePedido } from './pedidoPagoServicio';

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

function Pedidos() {
  const { usuario } = useAuth();

  const rol = normalizar(usuario?.rol)
    .replace(/^role_/, '');

  const esCocina = rol === 'cocina';

  const puedeRegistrar = [
    'admin',
    'administrador',
    'cajero'
  ].includes(rol);

  const puedeGestionar = puedeRegistrar || esCocina;
  usePedidosStream(puedeGestionar);

  const [vista, setVista] = useState(
    esCocina ? 'activos' : 'nuevo'
  );

  const [carrito, setCarrito] = useState([]);

  const [formulario, setFormulario] = useState({
    ...FORMULARIO_INICIAL
  });

  const [busqueda, setBusqueda] = useState('');
  const [busquedaPedido, setBusquedaPedido] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const [erroresFormulario, setErroresFormulario] = useState({});

  const [enviando, setEnviando] = useState(false);
  const [pedidoOcupado, setPedidoOcupado] = useState(null);
  const [mensaje, setMensaje] = useAvisoResultado();

  const [modal, setModal] = useState(null);
  const [pedidoRegistrado, setPedidoRegistrado] = useState(null);
  const [comprobanteActivo, setComprobanteActivo] = useState(null);
  const [pedidoCobro, setPedidoCobro] = useState(null);
  const [modoCobro, setModoCobro] = useState('pago');
  const [pedidoEntrega, setPedidoEntrega] = useState(null);
  const [errorEntrega, setErrorEntrega] = useState('');
  const [cobrando, setCobrando] = useState(false);
  const [erroresCobro, setErroresCobro] = useState({});
  const [errorCobro, setErrorCobro] = useState('');
  const [formularioCobro, setFormularioCobro] = useState({
    metodoPago: 'Efectivo', comprobante: 'Boleta', dniCliente: '',
    rucCliente: '', razonSocialCliente: '',
  });

  const [procesandoPdf, setProcesandoPdf] = useState(false);
  const [errorPdf, setErrorPdf] = useState('');

  const [requiereRevision, setRequiereRevision] = useState(false);

  const bloqueoRegistro = useRef(false);
  const bloqueoAccion = useRef(false);
  const bloqueoPdf = useRef(false);

  const {
    productos, clientes, setClientes, pedidosActivos, setPedidosActivos,
    cargando, cargandoActivos, errorCarga, errorActivos,
    cargarDatosIniciales, cargarPedidosActivos, bloqueoCargaActivos,
  } = usePedidosDatos({ esCocina, puedeGestionar, vista, setVista, bloqueoAccion });

  const clienteNuevo = formulario.idCliente === '__nuevo__';

  const formularioBloqueado = enviando || requiereRevision;

  const avisar = useCallback((texto, tipo = 'error') => {
    setMensaje({ texto, tipo });
  }, [setMensaje]);

  const notificarActualizacion = () => {
    window.dispatchEvent(
      new CustomEvent('focarela:pedidos-actualizados')
    );
  };

  const cerrarModal = useCallback(() => {
    setModal(null);
    setErrorPdf('');
    setErrorEntrega('');
  }, []);

  function cambiarCampo(campo, valor) {
    setFormulario(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    setErroresFormulario(anterior => ({
      ...anterior,
      [campo]: undefined
    }));
  }

  function limpiarPedido() {
    setCarrito([]);
    setFormulario({ ...FORMULARIO_INICIAL });
    setErroresFormulario({});
  }

  // ==========================================
  // BÚSQUEDAS Y CÁLCULOS
  // ==========================================

  function nombreCliente(pedido) {
    return (
      pedido.clienteNombre ||
      pedido.cliente?.nombre ||
      clientes.find(cliente =>
        String(cliente.idCliente) === String(pedido.idCliente)
      )?.nombre ||
      'Cliente no identificado'
    );
  }

  const nombreClienteActual = clienteNuevo
    ? formulario.nombreClienteNuevo.trim()
    : clientes.find(cliente =>
        String(cliente.idCliente) ===
        String(formulario.idCliente)
      )?.nombre || 'Sin seleccionar';

  const productosVisibles = filtrarProductos(productos, busqueda);
  const pedidosVisibles = filtrarPedidosActivos(
    pedidosActivos, busquedaPedido, filtroEstado, nombreCliente
  );

  const cantidadProductos = carrito.reduce(
    (cantidad, producto) => cantidad + producto.cantidad,
    0
  );

  const totalCentimos = carrito.reduce(
    (suma, producto) =>
      suma +
      Math.round(Number(producto.precio) * 100) *
      producto.cantidad,
    0
  );

  const total = totalCentimos / 100;

  // ==========================================
  // CARRITO
  // ==========================================

  function agregarProducto(producto) {
    if (formularioBloqueado || !puedeRegistrar) return;

    if (
      producto.precio == null ||
      !Number.isFinite(Number(producto.precio)) ||
      Number(producto.precio) < 0
    ) {
      avisar('El producto no tiene un precio válido.');
      return;
    }

    setCarrito(anterior => {
      const existe = anterior.find(
        item => item.idProducto === producto.idProducto
      );

      if (existe) {
        return anterior.map(item =>
          item.idProducto === producto.idProducto
            ? {
                ...item,
                cantidad: item.cantidad + 1
              }
            : item
        );
      }

      return [
        ...anterior,
        { ...producto, cantidad: 1 }
      ];
    });

    setErroresFormulario(anterior => ({
      ...anterior,
      carrito: undefined
    }));
  }

  function cambiarCantidad(idProducto, cambio) {
    if (formularioBloqueado) return;

    setCarrito(anterior =>
      anterior.map(producto =>
        producto.idProducto === idProducto
          ? {
              ...producto,
              cantidad: Math.max(
                1,
                producto.cantidad + cambio
              )
            }
          : producto
      )
    );
  }

  function quitarProducto(idProducto) {
    if (formularioBloqueado) return;

    setCarrito(anterior =>
      anterior.filter(
        producto => producto.idProducto !== idProducto
      )
    );
  }

  function cambiarVista(nuevaVista) {
    if (enviando) return;
    if (nuevaVista === 'nuevo' && !puedeRegistrar) return;

    setMensaje(null);
    setVista(nuevaVista);
  }

  // ==========================================
  // VALIDACIONES
  // ==========================================

  function validarPedido() {
    const errores = {};

    if (!puedeRegistrar) {
      avisar('No tienes permisos para registrar pedidos.');
      return false;
    }

    if (requiereRevision) {
      avisar('Primero debes revisar la operación anterior.');
      return false;
    }

    if (!usuario?.idUsuario) {
      avisar('Tu sesión no es válida.');
      return false;
    }

    if (!carrito.length) {
      errores.carrito = 'Agrega al menos un producto.';
    }

    if (!Number.isFinite(total) || total <= 0) {
      errores.carrito = 'El total del pedido debe ser mayor a cero.';
    }

    if (!formulario.idCliente) {
      errores.idCliente = 'Selecciona un cliente.';
    }

    if (clienteNuevo) {
      if (!formulario.nombreClienteNuevo.trim()) {
        errores.nombreClienteNuevo =
          'Ingresa el nombre del cliente.';
      }

      if (!/^\d{9}$/.test(formulario.telefonoClienteNuevo)) {
        errores.telefonoClienteNuevo =
          'Ingresa un teléfono de 9 dígitos.';
      }
    }

    if (
      formulario.tipo === 'Delivery' &&
      !formulario.referencia.trim()
    ) {
      errores.referencia =
        'Ingresa la dirección y referencia de entrega.';
    }

    if (
      formulario.comprobante === 'Ticket' &&
      !/^\d{8}$/.test(formulario.dniCliente)
    ) {
      errores.dniCliente = 'Ingresa un DNI de 8 dígitos.';
    }

    if (formulario.comprobante === 'Factura') {
      if (!/^\d{11}$/.test(formulario.rucCliente)) {
        errores.rucCliente = 'Ingresa un RUC de 11 dígitos.';
      }

      if (!formulario.razonSocialCliente.trim()) {
        errores.razonSocialCliente =
          'Ingresa la razón social.';
      }
    }

    setErroresFormulario(errores);

    if (Object.keys(errores).length > 0) {
      avisar('Revisa los campos señalados antes de continuar.');

      window.requestAnimationFrame(() => {
        const campo = Object.keys(errores)[0];

        document.getElementById(`pedido-${campo}`)?.focus();
      });

      return false;
    }

    setMensaje(null);
    return true;
  }

  function solicitarConfirmacion() {
    if (validarPedido()) {
      setModal('confirmacion');
    }
  }

  // ==========================================
  // REGISTRAR PEDIDO Y VENTA
  // ==========================================

  const registrarPedido = usePedidoRegistro({
    bloqueoRegistro, validarPedido, formulario, clienteNuevo,
    usuarioId: usuario?.idUsuario, carrito, totalCentimos, nombreClienteActual,
    setClientes, cambiarCampo, setEnviando, setModal, setMensaje,
    setComprobanteActivo, setPedidoRegistrado, limpiarPedido,
    notificarActualizacion, avisar, setRequiereRevision,
  });

  function iniciarCobro(pedido) {
    if (!puedeRegistrar || pedido.estado !== 'Listo' || normalizar(pedido.estadoPago) === 'pagado') return;
    setPedidoCobro(pedido);
    setModoCobro('pago');
    setFormularioCobro({ metodoPago: 'Efectivo', comprobante: 'Boleta', dniCliente: '', rucCliente: '', razonSocialCliente: '' });
    setErroresCobro({});
    setErrorCobro('');
    setModal('cobro-pedido');
  }

  function iniciarRecuperacionComprobante(pedido) {
    if (!puedeRegistrar || !pedido.ventaId || normalizar(pedido.estadoPago) !== 'pagado') return;
    setPedidoCobro(pedido);
    setModoCobro('recuperar');
    setFormularioCobro({ metodoPago: pedido.metodoPago || 'Efectivo', comprobante: 'Boleta', dniCliente: '', rucCliente: '', razonSocialCliente: '' });
    setErroresCobro({});
    setErrorCobro('');
    setModal('cobro-pedido');
  }

  function cambiarCampoCobro(campo, valor) {
    setFormularioCobro(anterior => ({ ...anterior, [campo]: valor }));
    setErroresCobro(anterior => ({ ...anterior, [campo]: undefined }));
  }

  async function confirmarCobro() {
    if (!puedeRegistrar || !pedidoCobro || bloqueoAccion.current || cobrando) return;
    const errores = {};
    if (formularioCobro.comprobante === 'Ticket' && !/^\d{8}$/.test(formularioCobro.dniCliente)) {
      errores.dniCliente = 'Ingresa un DNI de 8 dígitos.';
    }
    if (formularioCobro.comprobante === 'Factura') {
      if (!/^\d{11}$/.test(formularioCobro.rucCliente)) errores.rucCliente = 'Ingresa un RUC de 11 dígitos.';
      if (!formularioCobro.razonSocialCliente.trim()) errores.razonSocialCliente = 'Ingresa la razón social.';
    }
    setErroresCobro(errores);
    if (Object.keys(errores).length) return;

    bloqueoAccion.current = true;
    setCobrando(true);
    setPedidoOcupado(pedidoCobro.idPedido);
    setErrorCobro('');
    try {
      const venta = modoCobro === 'recuperar'
        ? await recuperarComprobantePedido({ ...pedidoCobro, nombreCliente: nombreCliente(pedidoCobro) }, formularioCobro)
        : await registrarPagoPedido({ ...pedidoCobro, nombreCliente: nombreCliente(pedidoCobro) }, formularioCobro,
          pedidoCobro.ventaId ? { idVenta: pedidoCobro.ventaId } : null);
      setPedidosActivos(anterior => anterior.map(item => item.idPedido === pedidoCobro.idPedido
        ? { ...item, estadoPago: venta.estadoPago || 'PAGADO', ventaId: venta.idVenta,
          comprobanteDisponible: venta.comprobanteDisponible ?? true }
        : item));
      setModal(null);
      setPedidoCobro(null);
      avisar(modoCobro === 'recuperar'
        ? `Comprobante de ${formatoOrden(pedidoCobro.numOrden)} recuperado.`
        : `Pedido pagado correctamente. ${formatoOrden(pedidoCobro.numOrden)}.`, 'exito');
      notificarActualizacion();
      await cargarPedidosActivos();
    } catch (error) {
      setErrorCobro(mensajeError(error));
      await cargarPedidosActivos();
    } finally {
      bloqueoAccion.current = false;
      setCobrando(false);
      setPedidoOcupado(null);
    }
  }

  // ACTUALIZAR ESTADO DEL PEDIDO
  // ==========================================

  async function avanzarEstado(pedido) {
    if (
      !puedeGestionar ||
      bloqueoAccion.current ||
      bloqueoCargaActivos.current
    ) return;

    const configuracion = ESTADOS[pedido.estado];

    if (!configuracion) return;
    if (configuracion.siguiente === 'Entregado') {
      if (normalizar(pedido.estadoPago) !== 'pagado') {
        avisar('Registra el pago antes de entregar el pedido.');
        return;
      }
      setPedidoEntrega(pedido);
      setErrorEntrega('');
      setModal('confirmacion-entrega');
      return;
    }

    bloqueoAccion.current = true;

    setPedidoOcupado(pedido.idPedido);
    setMensaje(null);

    try {
      const respuesta = await actualizarPedido(
        pedido.idPedido,
        { estado: configuracion.siguiente }
      );

      validarRespuesta(respuesta);

      setPedidosActivos(anterior =>
        anterior
          .map(item =>
            item.idPedido === pedido.idPedido
              ? {
                  ...item,
                  estado: configuracion.siguiente
                }
              : item
          )
      );

      avisar(
        `${formatoOrden(pedido.numOrden)} actualizado a ` +
        `${configuracion.siguiente}.`,
        'exito'
      );

      notificarActualizacion();

    } catch (error) {
      avisar(
        'No se pudo confirmar el cambio de estado. ' +
        mensajeError(error)
      );

      await cargarPedidosActivos();

    } finally {
      bloqueoAccion.current = false;
      setPedidoOcupado(null);
    }
  }

  async function confirmarEntrega() {
    const pedido = pedidoEntrega;
    if (!puedeRegistrar || !pedido || normalizar(pedido.estadoPago) !== 'pagado'
      || bloqueoAccion.current || bloqueoCargaActivos.current) return;
    bloqueoAccion.current = true;
    setPedidoOcupado(pedido.idPedido);
    try {
      validarRespuesta(await actualizarPedido(pedido.idPedido, { estado: 'Entregado' }));
      setPedidosActivos(anterior => anterior.map(item => item.idPedido === pedido.idPedido
        ? { ...item, estado: 'Entregado' } : item));
      setModal(null);
      setPedidoEntrega(null);
      avisar(`Pedido entregado correctamente. ${formatoOrden(pedido.numOrden)}.`, 'exito');
      notificarActualizacion();
      await cargarPedidosActivos();
    } catch (error) {
      setErrorEntrega('No se pudo confirmar la entrega. ' + mensajeError(error));
      await cargarPedidosActivos();
    } finally {
      bloqueoAccion.current = false;
      setPedidoOcupado(null);
    }
  }

  // ==========================================
  // COMPROBANTES
  // ==========================================

  async function verComprobante(pedido) {
    if (!puedeRegistrar || bloqueoAccion.current) return;
    bloqueoAccion.current = true;
    setPedidoOcupado(pedido.idPedido);
    setMensaje(null);
    setErrorPdf('');
    try {
      const documento = await consultarComprobantePedido(pedido);
      setComprobanteActivo(documento);
      setModal('comprobante');
    } catch (error) {
      avisar(mensajeError(error));
    } finally {
      bloqueoAccion.current = false;
      setPedidoOcupado(null);
    }
  }
  async function gestionarPdf(descargar = false) {
    if (
      !puedeRegistrar ||
      !comprobanteActivo?.idComprobante ||
      bloqueoPdf.current
    ) return;

    bloqueoPdf.current = true;

    setProcesandoPdf(true);
    setErrorPdf('');

    try {
      await obtenerPdfComprobante(
        comprobanteActivo,
        descargar
      );
      if (descargar) avisar('Comprobante listo. Se inició la descarga correctamente.', 'exito');

    } catch (error) {
      setErrorPdf('No se pudo descargar el comprobante. Inténtalo nuevamente.');

    } finally {
      bloqueoPdf.current = false;
      setProcesandoPdf(false);
    }
  }

  // ==========================================
  // CAMPOS DEL FORMULARIO
  // ==========================================

  function renderCampo(
    campo,
    etiqueta,
    placeholder,
    opciones = {}
  ) {
    const {
      maxLength = 150,
      numerico = false,
      requerido = false
    } = opciones;

    const error = erroresFormulario[campo];

    return (
      <div className="form-field">
        <label htmlFor={`pedido-${campo}`}>
          {etiqueta}
          {requerido && <span className="campo-requerido"> *</span>}
        </label>

        <input
          id={`pedido-${campo}`}
          type="text"
          value={formulario[campo]}
          placeholder={placeholder}
          maxLength={maxLength}
          required={requerido}
          inputMode={numerico ? 'numeric' : 'text'}
          className={error ? 'campo-error' : ''}
          aria-invalid={Boolean(error)}
          aria-describedby={
            error ? `error-${campo}` : undefined
          }
          onChange={evento => {
            const valor = numerico
              ? evento.target.value
                  .replace(/\D/g, '')
                  .slice(0, maxLength)
              : evento.target.value;

            cambiarCampo(campo, valor);
          }}
        />

        {error && (
          <small
            id={`error-${campo}`}
            className="texto-error"
          >
            {error}
          </small>
        )}
      </div>
    );
  }

  if (!puedeGestionar) {
    return (
      <main className="pedidos-page">
        <div className="pedido-estado-vacio">
          <h2>Acceso no disponible</h2>
          <p>No tienes permisos para gestionar pedidos.</p>
        </div>
      </main>
    );
  }

  // ==========================================
  // INTERFAZ
  // ==========================================

  return (
    <main className="pedidos-page">

      <div inert={modal ? true : undefined}>

        {/* ENCABEZADO */}

        <header className="pedidos-topbar">
          <div className="topbar-brand">
            <span className="brand-pizza" aria-hidden="true">
              🍕
            </span>

            <div>
              <p className="eyebrow">FOCARELA PIZZERÍA</p>

              <h1>Gestión de pedidos</h1>

              <p className="pedido-descripcion">
                {esCocina
                  ? 'Organiza la preparación de los pedidos.'
                  : 'Registra pedidos y controla su atención.'}
              </p>
            </div>
          </div>

        </header>

        {/* NAVEGACIÓN */}

        <nav
          className="pedidos-tabs"
          aria-label="Secciones de pedidos"
        >
          {puedeRegistrar && (
            <button
              type="button"
              className={`tab ${vista === 'nuevo' ? 'activo' : ''}`}
              aria-pressed={vista === 'nuevo'}
              disabled={enviando}
              onClick={() => cambiarVista('nuevo')}
            >
              ＋ Nuevo pedido
            </button>
          )}

          <button
            type="button"
            className={`tab ${vista === 'activos' ? 'activo' : ''}`}
            aria-pressed={vista === 'activos'}
            disabled={enviando}
            onClick={() => cambiarVista('activos')}
          >
            Pedidos activos
          </button>
        </nav>

        {/* MENSAJES DEL SISTEMA */}

        {mensaje && (
          <div
            className={`pedido-aviso ${mensaje.tipo}`}
            role={mensaje.tipo === 'error' ? 'alert' : 'status'}
          >
            <span>
              {mensaje.tipo === 'exito' ? '✓ ' : ''}
              {mensaje.texto}
            </span>

            <button
              type="button"
              onClick={() => setMensaje(null)}
              aria-label="Cerrar mensaje"
            >
              ×
            </button>
          </div>
        )}

        {requiereRevision && vista === 'nuevo' && (
          <div className="pedido-aviso advertencia">
            <div>
              <strong>Operación pendiente de revisión</strong>

              <p>
                Verifica el pedido anterior en Caja antes
                de registrar uno nuevo.
              </p>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  limpiarPedido();
                  setRequiereRevision(false);
                  setMensaje(null);
                }}
              >
                Ya revisé. Iniciar otro pedido
              </button>
            </div>
          </div>
        )}

        {/* NUEVO PEDIDO */}

        {vista === 'nuevo' && puedeRegistrar && (
          <>
            {cargando ? (
              <div className="pedido-estado-vacio" role="status">
                <span className="pedido-spinner" />
                <p>Cargando productos y clientes...</p>
              </div>

            ) : errorCarga ? (
              <div className="pedido-estado-vacio">
                <h3>No se pudo cargar la información</h3>

                <p role="alert">{errorCarga}</p>

                <button
                  type="button"
                  className="btn-primary"
                  onClick={cargarDatosIniciales}
                >
                  Volver a intentar
                </button>
              </div>

            ) : (
              <div className="pedidos-grid">

                <CatalogoProductos productos={productos} productosVisibles={productosVisibles}
                  busqueda={busqueda} setBusqueda={setBusqueda} carrito={carrito}
                  formularioBloqueado={formularioBloqueado} agregarProducto={agregarProducto} />
                {/* CARRITO */}

                <aside className="carrito-card">
                  <div className="card-header-flex">
                    <h3>Detalle del pedido</h3>

                    <span
                      className="badge-count"
                      aria-live="polite"
                    >
                      {cantidadProductos} productos
                    </span>
                  </div>

                  {carrito.length === 0 ? (
                    <div
                      className="carrito-vacio"
                      id="pedido-carrito"
                      tabIndex={-1}
                    >
                      <span aria-hidden="true">🛒</span>

                      <strong>Tu pedido está vacío</strong>

                      <p>
                        Agrega productos del menú para comenzar.
                      </p>
                    </div>

                  ) : (
                    <div className="carrito-lista">
                      {carrito.map(producto => (
                        <div
                          className="carrito-item"
                          key={producto.idProducto}
                        >
                          <div className="carrito-item-info">
                            <strong>{producto.nombre}</strong>

                            <small>
                              {soles(producto.precio)} c/u
                            </small>
                          </div>

                          <div className="carrito-item-controls">
                            <div className="qty-stepper">
                              <button
                                type="button"
                                className="qty-btn"
                                disabled={
                                  formularioBloqueado ||
                                  producto.cantidad <= 1
                                }
                                onClick={() =>
                                  cambiarCantidad(
                                    producto.idProducto,
                                    -1
                                  )
                                }
                                aria-label={
                                  `Disminuir ${producto.nombre}`
                                }
                              >
                                −
                              </button>

                              <span>{producto.cantidad}</span>

                              <button
                                type="button"
                                className="qty-btn"
                                disabled={formularioBloqueado}
                                onClick={() =>
                                  cambiarCantidad(
                                    producto.idProducto,
                                    1
                                  )
                                }
                                aria-label={
                                  `Aumentar ${producto.nombre}`
                                }
                              >
                                +
                              </button>
                            </div>

                            <strong className="item-subtotal">
                              {soles(
                                producto.precio * producto.cantidad
                              )}
                            </strong>

                            <button
                              type="button"
                              className="quitar-btn"
                              disabled={formularioBloqueado}
                              onClick={() =>
                                quitarProducto(producto.idProducto)
                              }
                              aria-label={`Quitar ${producto.nombre}`}
                              title="Quitar producto"
                            >
                              ×
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {erroresFormulario.carrito && (
                    <p className="texto-error" role="alert">
                      {erroresFormulario.carrito}
                    </p>
                  )}

                  <div
                    className="carrito-total-box"
                    aria-live="polite"
                  >
                    <span>Total a pagar</span>

                    <strong className="carrito-total">
                      {soles(total)}
                    </strong>
                  </div>

                  {/* FORMULARIO */}

                  <form
                    noValidate
                    onSubmit={evento => {
                      evento.preventDefault();
                      solicitarConfirmacion();
                    }}
                  >
                    <fieldset
                      className="pedido-fieldset"
                      disabled={formularioBloqueado}
                    >
                      <legend>Información del pedido</legend>

                      <div className="form-row">
                        <div className="form-field">
                          <label htmlFor="pedido-idCliente">
                            Cliente
                            <span className="campo-requerido"> *</span>
                          </label>

                          <select
                            id="pedido-idCliente"
                            value={formulario.idCliente}
                            onChange={e =>
                              cambiarCampo('idCliente', e.target.value)
                            }
                            required
                            aria-invalid={
                              Boolean(erroresFormulario.idCliente)
                            }
                            aria-describedby={
                              erroresFormulario.idCliente
                                ? 'error-idCliente'
                                : undefined
                            }
                            className={
                              erroresFormulario.idCliente
                                ? 'campo-error'
                                : ''
                            }
                          >
                            <option value="">
                              Selecciona un cliente
                            </option>

                            <option value="__nuevo__">
                              + Nuevo cliente
                            </option>

                            {clientes.map(cliente => (
                              <option
                                key={cliente.idCliente}
                                value={cliente.idCliente}
                              >
                                {cliente.nombre}
                              </option>
                            ))}
                          </select>

                          {erroresFormulario.idCliente && (
                            <small
                              id="error-idCliente"
                              className="texto-error"
                            >
                              {erroresFormulario.idCliente}
                            </small>
                          )}
                        </div>

                        <div className="form-field">
                          <label htmlFor="pedido-tipo">
                            Tipo de atención
                          </label>

                          <select
                            id="pedido-tipo"
                            value={formulario.tipo}
                            onChange={e =>
                              cambiarCampo('tipo', e.target.value)
                            }
                          >
                            <option>Salón</option>
                            <option>Para llevar</option>
                            <option>Delivery</option>
                          </select>
                        </div>
                      </div>

                      {clienteNuevo && (
                        <div className="pedido-cliente-nuevo">
                          <h4>Registrar nuevo cliente</h4>

                          {renderCampo(
                            'nombreClienteNuevo',
                            'Nombre completo',
                            'Nombre del cliente',
                            {
                              maxLength: 100,
                              requerido: true
                            }
                          )}

                          {renderCampo(
                            'telefonoClienteNuevo',
                            'Teléfono',
                            '999888777',
                            {
                              maxLength: 9,
                              numerico: true,
                              requerido: true
                            }
                          )}
                        </div>
                      )}

                      {renderCampo(
                        'referencia',
                        'Referencia del pedido',
                        formulario.tipo === 'Salón'
                          ? 'Ej. Mesa 04'
                          : formulario.tipo === 'Delivery'
                            ? 'Ej. Av. Lima 123, puerta azul'
                            : 'Ej. Retiro en local',
                        {
                          maxLength: 200,
                          requerido: formulario.tipo === 'Delivery'
                        }
                      )}

                      <p className="pedido-ayuda">
                        {formulario.tipo === 'Salón'
                          ? 'Indica la mesa o ubicación del cliente.'
                          : formulario.tipo === 'Delivery'
                            ? 'Indica la dirección de entrega.'
                            : 'Agrega información para identificar el retiro.'}
                      </p>

                      <div className="form-row">
                        <div className="form-field">
                          <label htmlFor="pedido-metodoPago">
                            Método de pago
                          </label>

                          <select
                            id="pedido-metodoPago"
                            value={formulario.metodoPago}
                            onChange={e =>
                              cambiarCampo(
                                'metodoPago',
                                e.target.value
                              )
                            }
                          >
                            <option>Efectivo</option>
                            <option>Tarjeta</option>
                            <option>Yape/Plin</option>
                          </select>
                        </div>

                        <div className="form-field">
                          <label htmlFor="pedido-comprobante">
                            Comprobante
                          </label>

                          <select
                            id="pedido-comprobante"
                            value={formulario.comprobante}
                            onChange={e =>
                              cambiarCampo(
                                'comprobante',
                                e.target.value
                              )
                            }
                          >
                            <option>Boleta</option>
                            <option>Ticket</option>
                            <option>Factura</option>
                          </select>
                        </div>
                      </div>

                      {formulario.comprobante === 'Ticket' &&
                        renderCampo(
                          'dniCliente',
                          'DNI del cliente',
                          '8 dígitos',
                          {
                            maxLength: 8,
                            numerico: true,
                            requerido: true
                          }
                        )
                      }

                      {formulario.comprobante === 'Factura' && (
                        <>
                          {renderCampo(
                            'rucCliente',
                            'RUC',
                            '11 dígitos',
                            {
                              maxLength: 11,
                              numerico: true,
                              requerido: true
                            }
                          )}

                          {renderCampo(
                            'razonSocialCliente',
                            'Razón social',
                            'Empresa S.A.C.',
                            {
                              maxLength: 150,
                              requerido: true
                            }
                          )}
                        </>
                      )}

                      <p className="pedido-ayuda">
                        Los campos marcados con * son obligatorios.
                      </p>

                      <div className="pedido-form-acciones">
                        <button
                          type="button"
                          className="btn-preview-ticket"
                          disabled={!carrito.length}
                          onClick={() => setModal('vista-previa')}
                        >
                          Vista previa del pedido
                        </button>

                        <button
                          type="submit"
                          className="registrar-btn"
                          disabled={!carrito.length || enviando}
                        >
                          {enviando
                            ? 'Registrando pedido...'
                            : 'Confirmar pedido'}
                        </button>
                      </div>
                    </fieldset>
                  </form>

                  <p className="registrar-nota">
                    Confirma el pedido únicamente después de
                    recibir el pago del cliente.
                  </p>
                </aside>
              </div>
            )}
          </>
        )}

        <PedidosListaActivos abierto={vista === 'activos'} cargando={cargandoActivos}
          ocupado={pedidoOcupado} actualizar={cargarPedidosActivos} estados={ESTADOS}
          pedidos={pedidosActivos} filtroEstado={filtroEstado} setFiltroEstado={setFiltroEstado}
          busqueda={busquedaPedido} setBusqueda={setBusquedaPedido} error={errorActivos}
          visibles={pedidosVisibles} puedeRegistrar={puedeRegistrar} nombreCliente={nombreCliente}
          avanzarEstado={avanzarEstado} iniciarCobro={iniciarCobro}
          verComprobante={verComprobante} recuperarComprobante={iniciarRecuperacionComprobante} />
      </div>

            <ModalConfirmacionPedido abierto={modal === 'confirmacion'} cerrar={cerrarModal}
        ocupado={enviando} nombreCliente={nombreClienteActual} cantidadProductos={cantidadProductos}
        formulario={formulario} total={total} confirmar={registrarPedido} />
      <ModalVistaPreviaPedido abierto={modal === 'vista-previa'} cerrar={cerrarModal}
        nombreCliente={nombreClienteActual} formulario={formulario} carrito={carrito} total={total} />
      <ModalPedidoExitoso abierto={modal === 'exito'} pedido={pedidoRegistrado}
        comprobante={comprobanteActivo} cerrar={cerrarModal} setModal={setModal} />
      <ModalComprobante abierto={modal === 'comprobante'} comprobante={comprobanteActivo}
        procesando={procesandoPdf} error={errorPdf} cerrar={cerrarModal} gestionarPdf={gestionarPdf} />
      <ModalCobroPedido pedido={modal === 'cobro-pedido' ? pedidoCobro : null}
        modo={modoCobro} formulario={formularioCobro} cambiarCampo={cambiarCampoCobro} errores={erroresCobro}
        procesando={cobrando} error={errorCobro} cerrar={cerrarModal} confirmar={confirmarCobro} />
      <ModalConfirmacionEntrega pedido={modal === 'confirmacion-entrega' ? pedidoEntrega : null}
        ocupado={pedidoOcupado !== null} error={errorEntrega} cerrar={cerrarModal} confirmar={confirmarEntrega} />
    </main>
  );
}

export default Pedidos;
