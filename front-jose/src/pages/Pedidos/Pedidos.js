import React, {
  useState,
  useEffect,
  useCallback,
  useRef
} from 'react';

import './Pedidos.css';

import { listarProductos } from '../../api/producto/apiproducto';
import { listarClientes, crearCliente } from '../../api/cliente/apicliente';

import {
  crearPedido,
  listarPedidos,
  actualizarPedido
} from '../../api/pedido/apipedido';

import {
  crearVenta,
  listarVentas
} from '../../api/venta/apiventa';

import {
  obtenerComprobantePorVenta,
  abrirPdfComprobante
} from '../../api/comprobante/apicomprobante';

import { useAuth } from '../../context/AuthContext';

// ==========================================
// CONSTANTES Y FUNCIONES AUXILIARES
// ==========================================

const ESTADOS = {
  Pendiente: {
    siguiente: 'En cocina',
    accion: 'Iniciar preparación'
  },
  'En cocina': {
    siguiente: 'Listo',
    accion: 'Marcar como listo'
  },
  Listo: {
    siguiente: 'Entregado',
    accion: 'Entregar pedido'
  }
};

const FORMULARIO_INICIAL = {
  idCliente: '',
  tipo: 'Salón',
  metodoPago: 'Efectivo',
  comprobante: 'Boleta',
  referencia: '',
  dniCliente: '',
  rucCliente: '',
  razonSocialCliente: '',
  nombreClienteNuevo: '',
  telefonoClienteNuevo: ''
};

const normalizar = valor =>
  String(valor ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const formatoOrden = numero =>
  numero == null
    ? 'Sin número'
    : `PED-${String(numero).padStart(3, '0')}`;

const soles = valor => {
  if (valor == null || !Number.isFinite(Number(valor))) {
    return '—';
  }

  return `S/ ${Number(valor).toFixed(2)}`;
};

const fechaActual = () =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());

const formatoFecha = fecha => {
  if (!fecha) return 'Sin fecha';

  const texto = String(fecha);

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    const [anio, mes, dia] = texto.split('-');
    return `${dia}/${mes}/${anio}`;
  }

  const fechaValida = new Date(texto);

  return Number.isNaN(fechaValida.getTime())
    ? 'Fecha no disponible'
    : fechaValida.toLocaleString('es-PE');
};

const obtenerDatos = respuesta =>
  respuesta?.data ?? respuesta;

function mensajeError(error) {
  const datos = error.response?.data;

  if (error.response?.status === 401) {
    return 'Tu sesión ha expirado. Vuelve a iniciar sesión.';
  }

  if (error.response?.status === 403) {
    return 'No tienes permisos para realizar esta operación.';
  }

  if (error.request && !error.response) {
    return 'No se pudo conectar con el servidor. Verifica tu conexión.';
  }

  return (
    (Array.isArray(datos?.listMessage)
      ? datos.listMessage.join(' ')
      : null) ||
    datos?.message ||
    error.message ||
    'Ocurrió un error inesperado.'
  );
}

function validarRespuesta(respuesta) {
  const datos = obtenerDatos(respuesta);

  if (
    normalizar(datos?.type) === 'error' ||
    datos?.error ||
    datos?.success === false
  ) {
    throw new Error(
      (Array.isArray(datos?.listMessage)
        ? datos.listMessage.join(' ')
        : null) ||
      datos?.message ||
      'El servidor rechazó la operación.'
    );
  }

  return datos;
}

function validarLista(respuesta) {
  const datos = validarRespuesta(respuesta);

  if (!Array.isArray(datos)) {
    throw new Error('El servidor devolvió información inválida.');
  }

  return datos;
}

function iconoProducto(producto) {
  const texto = normalizar(
    `${producto.nombre || ''} ${producto.categoriaNombre || ''}`
  );

  if (/bebida|gaseosa|coca|inca kola|jugo|agua/.test(texto)) {
    return '🥤';
  }

  if (/hamburguesa/.test(texto)) return '🍔';
  if (/papas/.test(texto)) return '🍟';
  if (/pasta|lasana|espagueti/.test(texto)) return '🍝';
  if (/postre|helado/.test(texto)) return '🍨';
  if (/pizza/.test(texto)) return '🍕';

  return '🍽️';
}

// ==========================================
// COMPONENTE MODAL ACCESIBLE
// ==========================================

function Modal({
  titulo,
  children,
  cerrar,
  ocupado = false
}) {
  const modalRef = useRef(null);

  useEffect(() => {
    const elementoAnterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    modalRef.current?.focus();

    return () => {
      document.body.style.overflow = overflowAnterior;

      if (elementoAnterior?.isConnected) {
        elementoAnterior.focus();
      }
    };
  }, []);

  useEffect(() => {
    function manejarTeclado(evento) {
      if (evento.key === 'Escape' && !ocupado) {
        cerrar();
      }

      if (evento.key !== 'Tab') return;

      const modal = modalRef.current;

      const elementos = modal?.querySelectorAll(
        'button:not(:disabled), input:not(:disabled), select:not(:disabled), [href]'
      );

      if (!elementos?.length) {
        evento.preventDefault();
        return;
      }

      const primero = elementos[0];
      const ultimo = elementos[elementos.length - 1];

      if (
        evento.shiftKey &&
        (
          document.activeElement === primero ||
          document.activeElement === modal
        )
      ) {
        evento.preventDefault();
        ultimo.focus();
      } else if (
        !evento.shiftKey &&
        document.activeElement === ultimo
      ) {
        evento.preventDefault();
        primero.focus();
      }
    }

    document.addEventListener('keydown', manejarTeclado);

    return () => {
      document.removeEventListener('keydown', manejarTeclado);
    };
  }, [cerrar, ocupado]);

  return (
    <div className="pedido-modal-overlay">
      <section
        className="pedido-modal"
        role="dialog"
        aria-modal="true"
        aria-label={titulo}
        ref={modalRef}
        tabIndex={-1}
      >
        <header className="pedido-modal-header">
          <h2>{titulo}</h2>

          <button
            type="button"
            className="pedido-cerrar"
            onClick={cerrar}
            disabled={ocupado}
            aria-label="Cerrar ventana"
          >
            ×
          </button>
        </header>

        {children}
      </section>
    </div>
  );
}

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

  const [vista, setVista] = useState(
    esCocina ? 'activos' : 'nuevo'
  );

  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pedidosActivos, setPedidosActivos] = useState([]);
  const [carrito, setCarrito] = useState([]);

  const [formulario, setFormulario] = useState({
    ...FORMULARIO_INICIAL
  });

  const [busqueda, setBusqueda] = useState('');
  const [busquedaPedido, setBusquedaPedido] = useState('');
  const [filtroEstado, setFiltroEstado] = useState('todos');

  const [cargando, setCargando] = useState(true);
  const [cargandoActivos, setCargandoActivos] = useState(false);

  const [errorCarga, setErrorCarga] = useState('');
  const [errorActivos, setErrorActivos] = useState('');
  const [erroresFormulario, setErroresFormulario] = useState({});

  const [enviando, setEnviando] = useState(false);
  const [pedidoOcupado, setPedidoOcupado] = useState(null);
  const [mensaje, setMensaje] = useState(null);

  const [modal, setModal] = useState(null);
  const [pedidoRegistrado, setPedidoRegistrado] = useState(null);
  const [comprobanteActivo, setComprobanteActivo] = useState(null);

  const [procesandoPdf, setProcesandoPdf] = useState(false);
  const [errorPdf, setErrorPdf] = useState('');

  const [requiereRevision, setRequiereRevision] = useState(false);

  const bloqueoRegistro = useRef(false);
  const bloqueoAccion = useRef(false);
  const bloqueoPdf = useRef(false);
  const bloqueoCargaActivos = useRef(false);

  const clienteNuevo = formulario.idCliente === '__nuevo__';

  const formularioBloqueado = enviando || requiereRevision;

  const avisar = (texto, tipo = 'error') => {
    setMensaje({ texto, tipo });
  };

  const notificarActualizacion = () => {
    window.dispatchEvent(
      new CustomEvent('focarela:pedidos-actualizados')
    );
  };

  const cerrarModal = useCallback(() => {
    setModal(null);
    setErrorPdf('');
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
  // CARGA DE INFORMACIÓN
  // ==========================================

  const cargarDatosIniciales = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');

    try {
      if (esCocina) {
        const respuestaClientes = await listarClientes();

        setClientes(validarLista(respuestaClientes));
        return;
      }

      const [respuestaProductos, respuestaClientes] =
        await Promise.all([
          listarProductos(),
          listarClientes()
        ]);

      const listaProductos = validarLista(respuestaProductos);

      setProductos(
        listaProductos.filter(producto => {
          const estado = normalizar(producto.estado);

          return (
            producto.estado === true ||
            producto.estado === 1 ||
            estado === 'true' ||
            estado === 'activo' ||
            estado === '1'
          );
        })
      );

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
      const respuesta = await listarPedidos();

      const datos = validarLista(respuesta);

      const activos = datos
        .filter(pedido =>
          Object.prototype.hasOwnProperty.call(
            ESTADOS,
            pedido.estado
          )
        )
        .sort(
          (a, b) =>
            String(a.fecha || '').localeCompare(
              String(b.fecha || '')
            )
        );

      setPedidosActivos(activos);

    } catch (error) {
      setErrorActivos(mensajeError(error));

    } finally {
      bloqueoCargaActivos.current = false;
      setCargandoActivos(false);
    }
  }, []);

  useEffect(() => {
    if (!puedeGestionar) return;

    if (esCocina) {
      setVista('activos');
    }

    cargarDatosIniciales();

  }, [
    esCocina,
    puedeGestionar,
    cargarDatosIniciales
  ]);

  useEffect(() => {
    if (vista !== 'activos' || !puedeGestionar) return;

    cargarPedidosActivos();

    const actualizar = () => {
      if (!bloqueoAccion.current) {
        cargarPedidosActivos();
      }
    };

    window.addEventListener(
      'focarela:pedidos-actualizados',
      actualizar
    );

    const intervalo = window.setInterval(() => {
      if (!document.hidden) {
        actualizar();
      }
    }, 30000);

    return () => {
      window.clearInterval(intervalo);

      window.removeEventListener(
        'focarela:pedidos-actualizados',
        actualizar
      );
    };

  }, [
    vista,
    puedeGestionar,
    cargarPedidosActivos
  ]);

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

  const productosVisibles = productos.filter(producto =>
    normalizar(
      `${producto.nombre || ''} ${producto.categoriaNombre || ''}`
    ).includes(normalizar(busqueda))
  );

  const pedidosVisibles = pedidosActivos.filter(pedido => {
    const coincideBusqueda = [
      formatoOrden(pedido.numOrden),
      nombreCliente(pedido),
      pedido.referencia,
      pedido.tipoEntrega,
      pedido.estado
    ].some(valor =>
      normalizar(valor).includes(normalizar(busquedaPedido))
    );

    const coincideEstado =
      filtroEstado === 'todos' ||
      pedido.estado === filtroEstado;

    return coincideBusqueda && coincideEstado;
  });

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

  async function registrarPedido() {
    if (bloqueoRegistro.current || !validarPedido()) return;

    bloqueoRegistro.current = true;

    setEnviando(true);
    setModal(null);
    setMensaje(null);
    setComprobanteActivo(null);

    let pedidoGuardado = null;
    let solicitudEnviada = false;

    try {
      let clienteId = formulario.idCliente;

      if (clienteNuevo) {
        const respuestaCliente = await crearCliente({
          nombre: formulario.nombreClienteNuevo.trim(),
          telefono: formulario.telefonoClienteNuevo
        });

        const cliente = validarRespuesta(respuestaCliente);

        if (!cliente?.idCliente) {
          throw new Error(
            'No se recibió el identificador del cliente.'
          );
        }

        clienteId = cliente.idCliente;

        setClientes(anterior => [
          ...anterior,
          {
            ...cliente,
            nombre:
              cliente.nombre ||
              formulario.nombreClienteNuevo.trim()
          }
        ]);

        cambiarCampo('idCliente', clienteId);
      }

      solicitudEnviada = true;

      const respuestaPedido = await crearPedido({
        idCliente: clienteId,
        idUsuario: usuario.idUsuario,
        estado: 'Pendiente',
        tipoEntrega: formulario.tipo,
        metodoPago: formulario.metodoPago,
        referencia: formulario.referencia.trim() || null,

        detalles: carrito.map(producto => ({
          idProducto: producto.idProducto,
          cantidad: producto.cantidad
        }))
      });

      const pedido = validarRespuesta(respuestaPedido);

      if (!pedido?.idPedido) {
        throw new Error(
          'No se pudo confirmar el registro del pedido.'
        );
      }

      pedidoGuardado = pedido;

      const totalBackend = Number(pedido.total);

      if (
        pedido.total == null ||
        !Number.isFinite(totalBackend) ||
        totalBackend <= 0
      ) {
        throw new Error(
          'El servidor no devolvió un total válido.'
        );
      }

      if (
        Math.round(totalBackend * 100) !== totalCentimos
      ) {
        throw new Error(
          'El precio del pedido cambió. Revisa el cobro en Caja.'
        );
      }

      const respuestaVenta = await crearVenta({
        idPedido: pedido.idPedido,
        fechaVenta: fechaActual(),
        total: totalBackend,
        metodoPago: formulario.metodoPago,
        estadoPago: 'PAGADO',
        tipoComprobante: formulario.comprobante.toUpperCase(),

        ...(formulario.comprobante === 'Ticket'
          ? {
              nombreCliente: nombreClienteActual,
              dniCliente: formulario.dniCliente
            }
          : {}),

        ...(formulario.comprobante === 'Factura'
          ? {
              razonSocialCliente:
                formulario.razonSocialCliente.trim(),
              rucCliente: formulario.rucCliente
            }
          : {})
      });

      const venta = validarRespuesta(respuestaVenta);

      const idVenta =
        venta?.idVenta ||
        venta?.venta?.idVenta ||
        venta?.data?.idVenta;

      if (!idVenta) {
        throw new Error(
          'No se pudo confirmar el registro de la venta.'
        );
      }

      setPedidoRegistrado({
        ...pedido,
        idVenta,
        total: totalBackend
      });

      limpiarPedido();
      notificarActualizacion();

      try {
        const respuestaComprobante =
          await obtenerComprobantePorVenta(idVenta);

        const documento = validarRespuesta(
          respuestaComprobante
        );

        if (!documento?.idComprobante) {
          throw new Error('Comprobante no disponible.');
        }

        setComprobanteActivo({
          ...documento,
          numOrden: pedido.numOrden
        });

      } catch (error) {
        avisar(
          'El pedido y el pago fueron registrados. ' +
          'Consulta el comprobante desde Caja o Comprobantes.',
          'advertencia'
        );
      }

      setModal('exito');

    } catch (error) {
      if (pedidoGuardado) {
        limpiarPedido();
        notificarActualizacion();

        setRequiereRevision(true);

        avisar(
          `${formatoOrden(pedidoGuardado.numOrden)} registrado. ` +
          'El cobro requiere revisión en Caja. ' +
          mensajeError(error),
          'advertencia'
        );

      } else if (solicitudEnviada) {
        setRequiereRevision(true);

        avisar(
          'No se pudo confirmar si el pedido fue registrado. ' +
          'Revisa Pedidos activos y Caja antes de reenviarlo. ' +
          mensajeError(error),
          'advertencia'
        );

      } else {
        avisar(mensajeError(error));
      }

    } finally {
      bloqueoRegistro.current = false;
      setEnviando(false);
    }
  }

  // ==========================================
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

    if (!pedido.idCliente || !pedido.idUsuario) {
      avisar('El pedido no contiene los datos necesarios.');
      return;
    }

    bloqueoAccion.current = true;

    setPedidoOcupado(pedido.idPedido);
    setMensaje(null);

    try {
      const respuesta = await actualizarPedido(
        pedido.idPedido,
        {
          idCliente: pedido.idCliente,
          idUsuario: pedido.idUsuario,
          estado: configuracion.siguiente,
          tipoEntrega: pedido.tipoEntrega,
          metodoPago: pedido.metodoPago,
          referencia: pedido.referencia ?? null
        }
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
          .filter(item =>
            Object.prototype.hasOwnProperty.call(
              ESTADOS,
              item.estado
            )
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
      let idVenta = pedido.idVenta || pedido.venta?.idVenta;

      if (!idVenta) {
        const respuesta = await listarVentas();
        const ventas = validarLista(respuesta);

        const venta = ventas.find(item =>
          String(item.idPedido) === String(pedido.idPedido) &&
          normalizar(item.estadoPago) === 'pagado'
        );

        idVenta = venta?.idVenta;
      }

      if (!idVenta) {
        throw new Error(
          'Este pedido todavía no tiene una venta pagada asociada.'
        );
      }

      const respuesta = await obtenerComprobantePorVenta(idVenta);

      const documento = validarRespuesta(respuesta);

      if (!documento?.idComprobante) {
        throw new Error(
          'El comprobante todavía no está disponible.'
        );
      }

      setComprobanteActivo({
        ...documento,
        numOrden: pedido.numOrden
      });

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
      await abrirPdfComprobante(
        comprobanteActivo.idComprobante,
        descargar
      );

    } catch (error) {
      setErrorPdf(
        'No se pudo obtener el PDF. ' +
        mensajeError(error)
      );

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

      <div inert={modal ? '' : undefined}>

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

          <div className="topbar-user">
            <div className="user-meta">
              <strong>
                {usuario?.nombre || 'Usuario'}{' '}
                {usuario?.apellido || ''}
              </strong>

              <span>{usuario?.rol}</span>
            </div>

            <div className="user-avatar" aria-hidden="true">
              {(usuario?.nombre || 'U')[0].toUpperCase()}
              {(usuario?.apellido || '').slice(0, 1).toUpperCase()}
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

                {/* CATÁLOGO */}

                <section className="menu-card">
                  <div className="card-header-flex">
                    <div>
                      <h3>Menú de productos</h3>

                      <p className="pedido-descripcion">
                        Selecciona los productos del pedido.
                      </p>
                    </div>

                    <span className="badge-count">
                      {productos.length} disponibles
                    </span>
                  </div>

                  <div className="pedido-buscador">
                    <label htmlFor="buscar-producto">
                      Buscar producto
                    </label>

                    <input
                      id="buscar-producto"
                      type="search"
                      value={busqueda}
                      placeholder="Buscar pizza, bebida..."
                      onChange={e => setBusqueda(e.target.value)}
                    />
                  </div>

                  <p className="pedido-resultados" aria-live="polite">
                    {productosVisibles.length} productos encontrados
                  </p>

                  {productosVisibles.length === 0 ? (
                    <div className="pedido-estado-vacio">
                      <span className="estado-icono">⌕</span>

                      <h3>No se encontraron productos</h3>

                      <p>Prueba con otro nombre de producto.</p>

                      {busqueda && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setBusqueda('')}
                        >
                          Limpiar búsqueda
                        </button>
                      )}
                    </div>

                  ) : (
                    <div className="productos-grid">
                      {productosVisibles.map(producto => {
                        const seleccionado = carrito.find(
                          item =>
                            item.idProducto === producto.idProducto
                        );

                        return (
                          <button
                            type="button"
                            key={producto.idProducto}
                            className={
                              `producto-card ${
                                seleccionado ? 'seleccionado' : ''
                              }`
                            }
                            disabled={formularioBloqueado}
                            onClick={() => agregarProducto(producto)}
                            aria-label={
                              `Agregar ${producto.nombre}, ` +
                              soles(producto.precio)
                            }
                          >
                            <span
                              className="producto-icono"
                              aria-hidden="true"
                            >
                              {iconoProducto(producto)}
                            </span>

                            <span className="producto-nombre">
                              {producto.nombre}
                            </span>

                            <strong className="producto-precio">
                              {soles(producto.precio)}
                            </strong>

                            <span className="producto-agregar">
                              {seleccionado
                                ? `${seleccionado.cantidad} agregado(s) · +`
                                : '+ Agregar'}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  )}
                </section>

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

        {/* PEDIDOS ACTIVOS */}

        {vista === 'activos' && (
          <section
            className="menu-card"
            aria-busy={cargandoActivos}
          >
            <div className="card-header-flex">
              <div>
                <h3>Pedidos en curso</h3>

                <p className="pedido-descripcion">
                  Controla la preparación y entrega de los pedidos.
                </p>
              </div>

              <button
                type="button"
                className="btn-refresh"
                disabled={
                  cargandoActivos ||
                  pedidoOcupado !== null
                }
                onClick={cargarPedidosActivos}
              >
                {cargandoActivos
                  ? 'Actualizando...'
                  : '↻ Actualizar lista'}
              </button>
            </div>

            <div className="pedido-resumen-estados">
              {Object.keys(ESTADOS).map(estado => (
                <button
                  type="button"
                  key={estado}
                  className={
                    `pedido-resumen ${
                      filtroEstado === estado ? 'activo' : ''
                    }`
                  }
                  aria-pressed={filtroEstado === estado}
                  onClick={() =>
                    setFiltroEstado(
                      filtroEstado === estado ? 'todos' : estado
                    )
                  }
                >
                  <span>{estado}</span>

                  <strong>
                    {
                      pedidosActivos.filter(
                        pedido => pedido.estado === estado
                      ).length
                    }
                  </strong>
                </button>
              ))}
            </div>

            <div className="pedido-filtros">
              <div className="form-field">
                <label htmlFor="buscar-pedido">
                  Buscar pedido
                </label>

                <input
                  id="buscar-pedido"
                  type="search"
                  placeholder="PED-001, cliente o referencia..."
                  value={busquedaPedido}
                  onChange={e => setBusquedaPedido(e.target.value)}
                />
              </div>

              <div className="form-field">
                <label htmlFor="filtro-estado">Estado</label>

                <select
                  id="filtro-estado"
                  value={filtroEstado}
                  onChange={e => setFiltroEstado(e.target.value)}
                >
                  <option value="todos">Todos los estados</option>
                  <option>Pendiente</option>
                  <option>En cocina</option>
                  <option>Listo</option>
                </select>
              </div>

              <button
                type="button"
                className="btn-secondary"
                onClick={() => {
                  setBusquedaPedido('');
                  setFiltroEstado('todos');
                }}
              >
                Limpiar filtros
              </button>
            </div>

            {errorActivos && (
              <div className="pedido-aviso error" role="alert">
                No se pudo actualizar la lista. Los datos
                mostrados podrían estar desactualizados.
                {' '}{errorActivos}
              </div>
            )}

            {cargandoActivos && !pedidosActivos.length ? (
              <div className="pedido-estado-vacio" role="status">
                <span className="pedido-spinner" />
                <p>Cargando pedidos...</p>
              </div>

            ) : pedidosVisibles.length === 0 ? (
              <div className="pedido-estado-vacio">
                <span className="estado-icono" aria-hidden="true">
                  📋
                </span>

                <h3>No hay pedidos para mostrar</h3>

                <p>
                  {errorActivos
                    ? 'Intenta actualizar la lista nuevamente.'
                    : busquedaPedido || filtroEstado !== 'todos'
                      ? 'No hay coincidencias con los filtros.'
                      : 'Los nuevos pedidos aparecerán aquí.'}
                </p>
              </div>

            ) : (
              <div
                className="table-scroll"
                role="region"
                aria-label="Tabla de pedidos activos"
                tabIndex={0}
              >
                <table className="pedidos-table">
                  <thead>
                    <tr>
                      <th scope="col">PEDIDO</th>
                      <th scope="col">CLIENTE / REFERENCIA</th>
                      <th scope="col">ESTADO</th>
                      <th scope="col">PRODUCTOS</th>
                      <th scope="col">TOTAL</th>
                      <th scope="col">ACCIONES</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pedidosVisibles.map(pedido => (
                      <tr key={pedido.idPedido}>
                        <td>
                          <strong className="pedido-id">
                            {formatoOrden(pedido.numOrden)}
                          </strong>

                          <div className="info-extra">
                            {formatoFecha(pedido.fecha)}
                          </div>
                        </td>

                        <td>
                          <strong>{nombreCliente(pedido)}</strong>

                          <div className="info-extra">
                            {pedido.tipoEntrega || 'Sin especificar'}
                          </div>

                          <div className="pedido-referencia">
                            {pedido.referencia || 'Sin referencia'}
                          </div>
                        </td>

                        <td>
                          <span
                            className={
                              `estado-pill estado-${
                                normalizar(pedido.estado)
                                  .replace(/\s+/g, '-')
                              }`
                            }
                          >
                            <span className="dot" aria-hidden="true" />

                            {pedido.estado}
                          </span>
                        </td>

                        <td>
                          <div className="pedido-detalles">
                            {(pedido.detalles || []).map(
                              (detalle, indice) => (
                                <div
                                  key={
                                    detalle.idDetalle ||
                                    `${pedido.idPedido}-${indice}`
                                  }
                                >
                                  <strong>
                                    {detalle.cantidad} ×
                                  </strong>{' '}

                                  {
                                    detalle.productoNombre ||
                                    detalle.nombreProducto ||
                                    detalle.nombre ||
                                    'Producto'
                                  }
                                </div>
                              )
                            )}
                          </div>
                        </td>

                        <td>
                          <strong className="pedido-total-tabla">
                            {soles(pedido.total)}
                          </strong>
                        </td>

                        <td>
                          <div className="action-buttons">
                            <button
                              type="button"
                              className="btn-action accion-btn"
                              disabled={
                                pedidoOcupado !== null ||
                                cargandoActivos ||
                                Boolean(errorActivos) ||
                                !pedido.idCliente ||
                                !pedido.idUsuario
                              }
                              onClick={() => avanzarEstado(pedido)}
                            >
                              {pedidoOcupado === pedido.idPedido
                                ? 'Procesando...'
                                : ESTADOS[pedido.estado]?.accion}
                            </button>

                            {puedeRegistrar && (
                              <button
                                type="button"
                                className="btn-action btn-ticket"
                                disabled={pedidoOcupado !== null}
                                onClick={() => verComprobante(pedido)}
                              >
                                Ver comprobante
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}

            <footer className="pedido-tabla-footer">
              <span>
                Mostrando {pedidosVisibles.length} de{' '}
                {pedidosActivos.length} pedidos activos.
              </span>

              <span>
                Actualización automática cada 30 segundos.
              </span>
            </footer>
          </section>
        )}
      </div>

      {/* MODAL DE CONFIRMACIÓN */}

      {modal === 'confirmacion' && (
        <Modal
          titulo="Confirmar pedido"
          cerrar={cerrarModal}
          ocupado={enviando}
        >
          <p className="pedido-modal-descripcion">
            Revisa los datos antes de registrar el pedido y el pago.
          </p>

          <div className="pedido-resumen-modal">
            <div>
              <span>Cliente</span>
              <strong>{nombreClienteActual}</strong>
            </div>

            <div>
              <span>Productos</span>
              <strong>{cantidadProductos}</strong>
            </div>

            <div>
              <span>Tipo de atención</span>
              <strong>{formulario.tipo}</strong>
            </div>

            <div>
              <span>Referencia</span>
              <strong>
                {formulario.referencia || 'Sin referencia'}
              </strong>
            </div>

            <div>
              <span>Método de pago</span>
              <strong>{formulario.metodoPago}</strong>
            </div>

            <div>
              <span>Comprobante</span>
              <strong>{formulario.comprobante}</strong>
            </div>
          </div>

          <div className="pedido-modal-total">
            <span>Total a pagar</span>
            <strong>{soles(total)}</strong>
          </div>

          <p className="pedido-ayuda">
            Al confirmar, estás indicando que recibiste el pago.
          </p>

          <div className="pedido-modal-acciones">
            <button
              type="button"
              className="btn-secondary"
              onClick={cerrarModal}
            >
              Volver a editar
            </button>

            <button
              type="button"
              className="btn-primary"
              disabled={enviando}
              onClick={registrarPedido}
            >
              Confirmar pago y pedido
            </button>
          </div>
        </Modal>
      )}

      {/* MODAL DE VISTA PREVIA */}

      {modal === 'vista-previa' && (
        <Modal
          titulo="Vista previa del pedido"
          cerrar={cerrarModal}
        >
          <p className="pedido-modal-descripcion">
            Documento informativo. Todavía no es un comprobante emitido.
          </p>

          <div className="pedido-resumen-modal">
            <div>
              <span>Cliente</span>
              <strong>{nombreClienteActual}</strong>
            </div>

            <div>
              <span>Tipo de atención</span>
              <strong>{formulario.tipo}</strong>
            </div>

            <div>
              <span>Referencia</span>
              <strong>
                {formulario.referencia || 'Sin referencia'}
              </strong>
            </div>
          </div>

          <div className="pedido-preview-scroll">
            <table className="receipt-table">
              <thead>
                <tr>
                  <th scope="col">CANT.</th>
                  <th scope="col">PRODUCTO</th>
                  <th scope="col">IMPORTE</th>
                </tr>
              </thead>

              <tbody>
                {carrito.map(producto => (
                  <tr key={producto.idProducto}>
                    <td>{producto.cantidad}</td>
                    <td>{producto.nombre}</td>
                    <td>
                      {soles(
                        producto.precio * producto.cantidad
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <div className="pedido-modal-total">
            <span>Total estimado</span>
            <strong>{soles(total)}</strong>
          </div>

          <div className="pedido-modal-acciones">
            <button
              type="button"
              className="btn-secondary"
              onClick={cerrarModal}
            >
              Continuar editando
            </button>
          </div>
        </Modal>
      )}

      {/* MODAL DE REGISTRO EXITOSO */}

      {modal === 'exito' && pedidoRegistrado && (
        <Modal
          titulo="Registro exitoso"
          cerrar={cerrarModal}
        >
          <div className="pedido-exito">
            <div className="pedido-exito-icono" aria-hidden="true">
              ✓
            </div>

            <h2>¡Pedido registrado!</h2>

            <strong className="pedido-exito-numero">
              {formatoOrden(pedidoRegistrado.numOrden)}
            </strong>

            <p>
              El pedido y el pago se registraron correctamente.
            </p>

            <strong className="pedido-exito-total">
              {soles(pedidoRegistrado.total)}
            </strong>

            <p className="pedido-ayuda">
              {comprobanteActivo
                ? 'El pedido está disponible para su preparación.'
                : 'Consulta el comprobante posteriormente desde Caja.'}
            </p>
          </div>

          <div className="pedido-modal-acciones">
            <button
              type="button"
              className="btn-secondary"
              onClick={cerrarModal}
            >
              Aceptar
            </button>

            {comprobanteActivo && (
              <button
                type="button"
                className="btn-primary"
                onClick={() => setModal('comprobante')}
              >
                Ver comprobante
              </button>
            )}
          </div>
        </Modal>
      )}

      {/* MODAL DEL COMPROBANTE */}

      {modal === 'comprobante' && comprobanteActivo && (
        <Modal
          titulo="Comprobante de venta"
          cerrar={cerrarModal}
          ocupado={procesandoPdf}
        >
          <div className="pedido-comprobante-header">
            <span>FOCARELA PIZZERÍA</span>

            <h2>
              {formatoOrden(comprobanteActivo.numOrden)}
            </h2>

            <strong>
              {comprobanteActivo.tipoComprobante || 'Comprobante'}
            </strong>

            <small>
              {comprobanteActivo.numeroComprobante ||
                'Número no disponible'}
            </small>
          </div>

          <div className="pedido-resumen-modal">
            {comprobanteActivo.fechaEmision && (
              <div>
                <span>Fecha de emisión</span>

                <strong>
                  {formatoFecha(comprobanteActivo.fechaEmision)}
                </strong>
              </div>
            )}

            {comprobanteActivo.nombreCliente && (
              <div>
                <span>Cliente</span>

                <strong>
                  {comprobanteActivo.nombreCliente}
                </strong>
              </div>
            )}

            {comprobanteActivo.metodoPago && (
              <div>
                <span>Método de pago</span>

                <strong>
                  {comprobanteActivo.metodoPago}
                </strong>
              </div>
            )}
          </div>

          {comprobanteActivo.total != null && (
            <div className="pedido-modal-total">
              <span>Total pagado</span>

              <strong>
                {soles(comprobanteActivo.total)}
              </strong>
            </div>
          )}

          <p className="pedido-ayuda">
            El PDF contiene los datos del comprobante
            generado por el servidor.
          </p>

          {errorPdf && (
            <div className="pedido-aviso error" role="alert">
              {errorPdf}
            </div>
          )}

          {procesandoPdf && (
            <div className="pedido-procesando" role="status">
              <span className="pedido-spinner" />
              Obteniendo documento PDF...
            </div>
          )}

          <div className="pedido-modal-acciones">
            <button
              type="button"
              className="btn-secondary"
              disabled={procesandoPdf}
              onClick={cerrarModal}
            >
              Cerrar
            </button>

            <button
              type="button"
              className="btn-secondary"
              disabled={procesandoPdf}
              onClick={() => gestionarPdf(false)}
            >
              Ver PDF
            </button>

            <button
              type="button"
              className="btn-primary"
              disabled={procesandoPdf}
              onClick={() => gestionarPdf(true)}
            >
              Descargar PDF
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}

export default Pedidos;