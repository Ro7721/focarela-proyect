import React, {
  useCallback,
  useEffect,
  useState,
  useRef
} from "react";

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer
} from "recharts";

import "./Dashboard.css";

import Topbar from "../../components/Topbar";

import { listarPedidos } from "../../api/pedido/apipedido";
import { listarClientes } from "../../api/cliente/apicliente";
import { listarVentas } from "../../api/venta/apiventa";

import { useAuth } from "../../context/AuthContext";

// ==========================================
// FUNCIONES AUXILIARES
// ==========================================

const normalizar = (valor) =>
  String(valor ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

const soles = (valor) => {
  if (
    valor == null ||
    !Number.isFinite(Number(valor))
  ) {
    return "—";
  }

  return `S/ ${Number(valor).toFixed(2)}`;
};

const formatoOrden = (numero) =>
  numero == null
    ? "Sin número"
    : `PED-${String(numero).padStart(3, "0")}`;

const fechaLima = (fecha = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", {
    timeZone: "America/Lima",
    year: "numeric",
    month: "2-digit",
    day: "2-digit"
  }).format(fecha);

const obtenerFechaVenta = (fecha) => {
  if (!fecha) return "";

  const texto = String(fecha);

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return texto;
  }

  // Fecha local enviada por Spring Boot
  if (
    /^\d{4}-\d{2}-\d{2}T/.test(texto) &&
    !/(Z|[+-]\d{2}:?\d{2})$/.test(texto)
  ) {
    return texto.slice(0, 10);
  }

  const fechaValida = new Date(texto);

  return Number.isNaN(fechaValida.getTime())
    ? ""
    : fechaLima(fechaValida);
};

const formatoFecha = (fecha) => {
  if (!fecha) return "Sin fecha";

  const texto = String(fecha);

  const coincidencia = texto.match(
    /^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2})(?::\d{2}(?:\.\d+)?)?)?$/
  );

  if (coincidencia) {
    const [, anio, mes, dia, hora, minuto] =
      coincidencia;

    return (
      `${dia}/${mes}/${anio}` +
      (hora ? ` · ${hora}:${minuto}` : "")
    );
  }

  const fechaValida = new Date(texto);

  if (Number.isNaN(fechaValida.getTime())) {
    return "Fecha no disponible";
  }

  return fechaValida.toLocaleString("es-PE", {
    timeZone: "America/Lima",
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  });
};

const detalleTexto = (pedido) =>
  (pedido.detalles || [])
    .map(
      (detalle) =>
        `${detalle.cantidad} × ${
          detalle.productoNombre ||
          detalle.nombreProducto ||
          detalle.nombre ||
          "Producto"
        }`
    )
    .join(", ");

const estadoClase = (estado) =>
  normalizar(estado).replace(/\s+/g, "-");

const esPedidoActivo = (pedido) =>
  ["pendiente", "en cocina", "listo"].includes(
    normalizar(pedido.estado)
  );

const esVentaPagada = (venta) =>
  normalizar(venta.estadoPago) === "pagado";

const sumarVentas = (ventas) =>
  ventas.reduce((total, venta) => {
    const importe = Number(venta.total);

    return (
      total +
      (
        venta.total != null &&
        Number.isFinite(importe)
          ? Math.round(importe * 100)
          : 0
      )
    );
  }, 0) / 100;

function validarLista(respuesta) {
  const datos = respuesta?.data ?? respuesta;

  if (!Array.isArray(datos)) {
    throw new Error(
      "El servidor devolvió información inválida."
    );
  }

  return datos;
}

function mensajeError(error) {
  if (error?.response?.status === 401) {
    return "Tu sesión ha expirado. Vuelve a iniciar sesión.";
  }

  if (error?.response?.status === 403) {
    return "No tienes permisos para consultar esta información.";
  }

  if (error?.request && !error?.response) {
    return "No se pudo conectar con el servidor.";
  }

  return "No se pudo obtener la información. Intenta nuevamente.";
}

function obtenerUltimosDias(hoy, cantidad = 7) {
  const fechaBase = new Date(`${hoy}T12:00:00Z`);

  return Array.from(
    { length: cantidad },
    (_, indice) => {
      const fecha = new Date(fechaBase);

      fecha.setUTCDate(
        fecha.getUTCDate() -
        (cantidad - 1 - indice)
      );

      const clave = fecha
        .toISOString()
        .slice(0, 10);

      return {
        fecha: clave,
        dia: `${clave.slice(8, 10)}/${clave.slice(5, 7)}`
      };
    }
  );
}

// ==========================================
// ICONOS SVG
// Sin instalar librerías adicionales
// ==========================================

function Icono({ nombre, size = 20 }) {
  const iconos = {
    ventas: (
      <>
        <path d="M12 2v20" />
        <path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6" />
      </>
    ),

    pedidos: (
      <>
        <rect x="5" y="4" width="14" height="17" rx="2" />
        <path d="M9 4V2h6v2M9 10h6M9 14h6M9 18h4" />
      </>
    ),

    reloj: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v5l3 2" />
      </>
    ),

    grafico: (
      <>
        <path d="M3 3v18h18" />
        <path d="m7 15 5-5 4 3 5-7" />
      </>
    ),

    actualizar: (
      <>
        <path d="M20 7v5h-5M4 17v-5h5" />
        <path d="M5 8a8 8 0 0 1 13-3l2 3M4 16l2 3a8 8 0 0 0 13-3" />
      </>
    ),

    buscar: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),

    ver: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),

    check: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="m8 12 3 3 5-6" />
      </>
    ),

    alerta: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v6M12 17h.01" />
      </>
    ),

    cerrar: (
      <path d="m6 6 12 12M18 6 6 18" />
    ),

    izquierda: (
      <path d="m15 18-6-6 6-6" />
    ),

    derecha: (
      <path d="m9 18 6-6-6-6" />
    )
  };

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {iconos[nombre] || iconos.pedidos}
    </svg>
  );
}

// ==========================================
// COMPONENTE ESTADO DEL PEDIDO
// ==========================================

function EstadoPedido({ estado }) {
  return (
    <span
      className={`estado-badge ${estadoClase(estado)}`}
    >
      <span
        className="estado-dot"
        aria-hidden="true"
      />

      {estado || "Sin estado"}
    </span>
  );
}

// ==========================================
// COMPONENTE ESTADO VACÍO
// ==========================================

function EstadoVacio({
  titulo,
  descripcion,
  icono = "pedidos",
  children
}) {
  return (
    <div className="empty-state">
      <div className="empty-icon">
        <Icono nombre={icono} size={30} />
      </div>

      <strong>{titulo}</strong>

      <p>{descripcion}</p>

      {children}
    </div>
  );
}

// ==========================================
// MODAL DE DETALLE
// ==========================================

function ModalPedido({ pedido, cerrar }) {
  const modalRef = useRef(null);

  useEffect(() => {
    const elementoAnterior = document.activeElement;
    const overflowAnterior =
      document.body.style.overflow;

    document.body.style.overflow = "hidden";

    modalRef.current?.focus();

    function manejarTeclado(evento) {
      if (evento.key === "Escape") {
        cerrar();
      }

      if (evento.key !== "Tab") return;

      const elementos =
        modalRef.current?.querySelectorAll(
          "button:not(:disabled), a[href], input:not(:disabled)"
        );

      if (!elementos?.length) {
        evento.preventDefault();
        return;
      }

      const primero = elementos[0];

      const ultimo =
        elementos[elementos.length - 1];

      if (
        evento.shiftKey &&
        (
          document.activeElement === primero ||
          document.activeElement === modalRef.current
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

    document.addEventListener(
      "keydown",
      manejarTeclado
    );

    return () => {
      document.body.style.overflow =
        overflowAnterior;

      document.removeEventListener(
        "keydown",
        manejarTeclado
      );

      if (elementoAnterior?.isConnected) {
        elementoAnterior.focus();
      }
    };
  }, [cerrar]);

  const referencia =
    pedido.referencia ||
    pedido.nota ||
    pedido.direccion;

  return (
    <div
      className="order-modal-backdrop"
      onMouseDown={(evento) => {
        if (evento.target === evento.currentTarget) {
          cerrar();
        }
      }}
    >
      <section
        className="order-detail-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="dashboard-modal-titulo"
        ref={modalRef}
        tabIndex={-1}
      >
        <header className="modal-title">
          <div>
            <span className="eyebrow">
              DETALLE DEL PEDIDO
            </span>

            <h2 id="dashboard-modal-titulo">
              {formatoOrden(pedido.numOrden)}
            </h2>

            <p>{formatoFecha(pedido.fecha)}</p>
          </div>

          <button
            type="button"
            className="modal-close"
            onClick={cerrar}
            aria-label="Cerrar detalle del pedido"
          >
            <Icono nombre="cerrar" />
          </button>
        </header>

        <div className="modal-status">
          <span>Estado actual</span>

          <EstadoPedido estado={pedido.estado} />
        </div>

        <div className="customer-detail">
          <div>
            <span>Cliente</span>

            <strong>
              {pedido.cliente || "No identificado"}
            </strong>
          </div>

          <div>
            <span>Teléfono</span>

            <strong>
              {pedido.telefono || "No registrado"}
            </strong>
          </div>

          <div>
            <span>Tipo de atención</span>

            <strong>
              {pedido.tipoEntrega || "No registrado"}
            </strong>
          </div>

          <div>
            <span>Método de pago</span>

            <strong>
              {pedido.metodoPago || "No registrado"}
            </strong>
          </div>
        </div>

        <div className="delivery-address">
          <strong>Referencia del pedido</strong>

          <p>
            {referencia || "Sin referencia registrada"}
          </p>
        </div>

        <div className="order-lines">
          <h3>Productos del pedido</h3>

          {!pedido.detalles?.length ? (
            <p className="dashboard-muted">
              No hay detalles disponibles.
            </p>
          ) : (
            pedido.detalles.map(
              (detalle, indice) => {
                const subtotal =
                  detalle.subtotal ??
                  (
                    detalle.precioUnitario != null
                      ? Number(detalle.precioUnitario) *
                        Number(detalle.cantidad)
                      : null
                  );

                return (
                  <div
                    className="order-line"
                    key={
                      detalle.idDetalle ||
                      detalle.idDetallePedido ||
                      `${pedido.idPedido}-${indice}`
                    }
                  >
                    <div className="order-line-product">
                      <span className="order-quantity">
                        {detalle.cantidad}×
                      </span>

                      <span>
                        {detalle.productoNombre ||
                          detalle.nombreProducto ||
                          detalle.nombre ||
                          "Producto"}
                      </span>
                    </div>

                    <strong>
                      {soles(subtotal)}
                    </strong>
                  </div>
                );
              }
            )
          )}
        </div>

        <div className="modal-total">
          <span>Total del pedido</span>

          <strong>
            {soles(pedido.total)}
          </strong>
        </div>

        <footer className="modal-actions">
          <button
            type="button"
            className="dashboard-primary-button"
            onClick={cerrar}
          >
            Cerrar detalle
          </button>
        </footer>
      </section>
    </div>
  );
}

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

function Dashboard() {
  const { usuario } = useAuth();

  const rol = String(usuario?.rol || "")
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, "");

  const puedeVerVentas = [
    "ADMIN",
    "ADMINISTRADOR",
    "CAJERO"
  ].includes(rol);

  const puedeVerPedidos =
    puedeVerVentas || rol === "COCINA";

  const [pedidos, setPedidos] = useState([]);
  const [ventas, setVentas] = useState([]);

  const [seleccionado, setSeleccionado] =
    useState(null);

  const [cargando, setCargando] =
    useState(true);

  const [errorPedidos, setErrorPedidos] =
    useState("");

  const [errorVentas, setErrorVentas] =
    useState("");

  const [errorClientes, setErrorClientes] =
    useState("");

  const [pedidosCargados, setPedidosCargados] =
    useState(false);

  const [ventasCargadas, setVentasCargadas] =
    useState(false);

  const [ultimaActualizacion, setUltimaActualizacion] =
    useState(null);

  const [busqueda, setBusqueda] =
    useState("");

  const [filtroEstado, setFiltroEstado] =
    useState("todos");

  const [pagina, setPagina] =
    useState(1);

  const [mostrarTodosActivos, setMostrarTodosActivos] =
    useState(false);

  const [hoy, setHoy] =
    useState(fechaLima);

  const solicitudRef = useRef(0);

  const POR_PAGINA = 8;

  const cerrarModal = useCallback(() => {
    setSeleccionado(null);
  }, []);

  // ==========================================
  // CARGA DE DATOS
  // ==========================================

  const cargar = useCallback(async () => {
    if (!puedeVerPedidos) return;

    const solicitud = ++solicitudRef.current;

    setCargando(true);
    setHoy(fechaLima());

    try {
      const tareas = [
        Promise.resolve().then(listarPedidos),
        Promise.resolve().then(listarClientes),
        puedeVerVentas
          ? Promise.resolve().then(listarVentas)
          : Promise.resolve([])
      ];

      const [
        resultadoPedidos,
        resultadoClientes,
        resultadoVentas
      ] = await Promise.allSettled(tareas);

      if (solicitud !== solicitudRef.current) {
        return;
      }

      let clientes = [];

      // CLIENTES

      try {
        if (resultadoClientes.status === "rejected") {
          throw resultadoClientes.reason;
        }

        clientes = validarLista(
          resultadoClientes.value
        );

        setErrorClientes("");

      } catch (error) {
        setErrorClientes(
          "No se pudieron actualizar los datos de los clientes."
        );
      }

      const clientesPorId = new Map(
        clientes.map((cliente) => [
          String(cliente.idCliente),
          cliente
        ])
      );

      // PEDIDOS

      try {
        if (resultadoPedidos.status === "rejected") {
          throw resultadoPedidos.reason;
        }

        const datosPedidos = validarLista(
          resultadoPedidos.value
        );

        const pedidosOrdenados = datosPedidos
          .map((pedido) => {
            const cliente = clientesPorId.get(
              String(pedido.idCliente)
            );

            return {
              ...pedido,

              cliente:
                cliente?.nombre ||
                pedido.clienteNombre ||
                pedido.cliente?.nombre ||
                "Cliente no identificado",

              telefono:
                cliente?.telefono ||
                pedido.telefono ||
                pedido.cliente?.telefono ||
                null
            };
          })
          .sort((a, b) =>
            String(b.fecha || "").localeCompare(
              String(a.fecha || "")
            )
          );

        setPedidos(pedidosOrdenados);
        setPedidosCargados(true);
        setErrorPedidos("");

      } catch (error) {
        setErrorPedidos(mensajeError(error));
      }

      // VENTAS

      if (puedeVerVentas) {
        try {
          if (resultadoVentas.status === "rejected") {
            throw resultadoVentas.reason;
          }

          const datosVentas = validarLista(
            resultadoVentas.value
          );

          setVentas(datosVentas);
          setVentasCargadas(true);
          setErrorVentas("");

        } catch (error) {
          setErrorVentas(mensajeError(error));
        }

      } else {
        setVentas([]);
        setVentasCargadas(false);
        setErrorVentas("");
      }

      setUltimaActualizacion(new Date());

    } finally {
      if (solicitud === solicitudRef.current) {
        setCargando(false);
      }
    }

  }, [puedeVerPedidos, puedeVerVentas]);

  // ==========================================
  // ACTUALIZACIÓN AUTOMÁTICA
  // ==========================================

  useEffect(() => {
    if (!puedeVerPedidos) return;

    cargar();

    const actualizar = () => {
      if (!document.hidden) {
        cargar();
      }
    };

    window.addEventListener(
      "focarela:pedidos-actualizados",
      actualizar
    );

    const intervalo = window.setInterval(
      actualizar,
      60000
    );

    return () => {
      solicitudRef.current += 1;

      window.clearInterval(intervalo);

      window.removeEventListener(
        "focarela:pedidos-actualizados",
        actualizar
      );
    };

  }, [cargar, puedeVerPedidos]);

  // ==========================================
  // PEDIDOS ACTIVOS
  // ==========================================

  const activos = pedidos
    .filter(esPedidoActivo)
    .sort((a, b) =>
      String(a.fecha || "").localeCompare(
        String(b.fecha || "")
      )
    );

  const activosVisibles = mostrarTodosActivos
    ? activos
    : activos.slice(0, 5);

  const pedidosHoy = pedidos.filter(
    (pedido) =>
      obtenerFechaVenta(pedido.fecha) === hoy
  );

  // ==========================================
  // VENTAS PAGADAS
  // ==========================================

  const ventasPagadas =
    ventas.filter(esVentaPagada);

  const ventasPagadasHoy =
    ventasPagadas.filter(
      (venta) =>
        obtenerFechaVenta(venta.fechaVenta) === hoy
    );

  const ventasHoy =
    sumarVentas(ventasPagadasHoy);

  const totalVentasPagadas =
    sumarVentas(ventasPagadas);

  // ==========================================
  // GRÁFICO DE LOS ÚLTIMOS 7 DÍAS
  // ==========================================

  const ventasPorDia = obtenerUltimosDias(hoy)
    .map((dia) => ({
      ...dia,

      ventas: sumarVentas(
        ventasPagadas.filter(
          (venta) =>
            obtenerFechaVenta(venta.fechaVenta) ===
            dia.fecha
        )
      )
    }));

  const totalSemana = ventasPorDia.reduce(
    (total, dia) => total + dia.ventas,
    0
  );

  // ==========================================
  // FILTROS Y PAGINACIÓN
  // ==========================================

  const pedidosFiltrados = pedidos.filter(
    (pedido) => {
      const coincideBusqueda = [
        formatoOrden(pedido.numOrden),
        pedido.cliente,
        pedido.estado,
        pedido.referencia,
        pedido.nota,
        pedido.tipoEntrega
      ].some((valor) =>
        normalizar(valor).includes(
          normalizar(busqueda)
        )
      );

      const coincideEstado =
        filtroEstado === "todos" ||
        normalizar(pedido.estado) === filtroEstado;

      return coincideBusqueda && coincideEstado;
    }
  );

  const totalPaginas = Math.max(
    1,
    Math.ceil(
      pedidosFiltrados.length / POR_PAGINA
    )
  );

  const paginaActual = Math.min(
    pagina,
    totalPaginas
  );

  const inicio =
    (paginaActual - 1) * POR_PAGINA;

  const pedidosVisibles = pedidosFiltrados.slice(
    inicio,
    inicio + POR_PAGINA
  );

  function limpiarFiltros() {
    setBusqueda("");
    setFiltroEstado("todos");
    setPagina(1);
  }

  // ==========================================
  // TARJETAS DE ESTADÍSTICAS
  // ==========================================

  const valorPedidos = (valor) =>
    pedidosCargados
      ? String(valor)
      : "—";

  const valorVentas = (valor) =>
    ventasCargadas
      ? soles(valor)
      : "—";

  const stats = [
    ...(puedeVerVentas
      ? [
          {
            value: valorVentas(ventasHoy),
            label: "Ventas pagadas hoy",
            icon: "ventas",
            badge: ventasCargadas
              ? `${ventasPagadasHoy.length} ventas pagadas`
              : "Datos no disponibles",
            badgeType: "green",
            desactualizado: Boolean(errorVentas)
          }
        ]
      : []),

    {
      value: valorPedidos(activos.length),
      label: "Pedidos activos",
      icon: "reloj",
      badge: pedidosCargados
        ? "Pendientes de atención"
        : "Datos no disponibles",
      badgeType: "orange",
      desactualizado: Boolean(errorPedidos)
    },

    {
      value: valorPedidos(pedidosHoy.length),
      label: "Pedidos de hoy",
      icon: "pedidos",
      badge: "Registrados durante el día",
      badgeType: "blue",
      desactualizado: Boolean(errorPedidos)
    },

    {
      value: valorPedidos(pedidos.length),
      label: "Pedidos registrados",
      icon: "pedidos",
      badge: "Historial disponible",
      badgeType: "gray",
      desactualizado: Boolean(errorPedidos)
    },

    ...(puedeVerVentas
      ? [
          {
            value: valorVentas(totalVentasPagadas),
            label: "Ventas pagadas acumuladas",
            icon: "grafico",
            badge: "Historial de ventas",
            badgeType: "green",
            desactualizado: Boolean(errorVentas)
          }
        ]
      : [])
  ];

  // ==========================================
  // CONTROL DE ACCESO
  // ==========================================

  if (!puedeVerPedidos) {
    return (
      <main className="main-content dashboard-main">
        <Topbar titulo="Dashboard" />

        <EstadoVacio
          titulo="Acceso no disponible"
          descripcion="Tu rol no tiene permisos para consultar este módulo."
          icono="alerta"
        />
      </main>
    );
  }

  // ==========================================
  // INTERFAZ PRINCIPAL
  // ==========================================

  return (
    <main className="main-content dashboard-main">

      <div inert={seleccionado ? true : undefined}>

        <Topbar titulo="Dashboard" />

        {/* ENCABEZADO */}

        <header className="dashboard-heading">
          <div>
            <p className="eyebrow">
              RESUMEN OPERATIVO
            </p>

            <h2>Resumen del negocio</h2>

            <p>
              Consulta los pedidos
              {puedeVerVentas ? " y las ventas" : ""}
              {" "}de FOCARELA.
            </p>

            <div
              className="dashboard-update-info"
              role="status"
            >
              <span
                className={`connection-dot ${
                  cargando
                    ? "loading"
                    : errorPedidos ||
                      errorVentas ||
                      errorClientes
                      ? "warning"
                      : "connected"
                }`}
                aria-hidden="true"
              />

              {cargando
                ? "Actualizando información..."
                : errorPedidos ||
                  errorVentas ||
                  errorClientes
                  ? "Información parcialmente disponible"
                  : ultimaActualizacion
                    ? `Última actualización: ${
                        ultimaActualizacion.toLocaleTimeString(
                          "es-PE",
                          {
                            timeZone: "America/Lima",
                            hour: "2-digit",
                            minute: "2-digit",
                            second: "2-digit",
                            hour12: false
                          }
                        )
                      }`
                    : "Sin actualizar"}
            </div>
          </div>

          <button
            type="button"
            className="refresh-button"
            onClick={cargar}
            disabled={cargando}
          >
            <span className={cargando ? "dashboard-spin" : ""}>
              <Icono nombre="actualizar" size={18} />
            </span>

            {cargando
              ? "Actualizando..."
              : "Actualizar datos"}
          </button>
        </header>

        {/* MENSAJES DE ERROR */}

        {(errorPedidos ||
          errorVentas ||
          errorClientes) && (
          <div
            className="dashboard-alert"
            role="alert"
          >
            <Icono nombre="alerta" size={23} />

            <div className="dashboard-alert-content">
              <strong>
                No se pudo actualizar toda la información
              </strong>

              {errorPedidos && (
                <p>Pedidos: {errorPedidos}</p>
              )}

              {errorVentas && (
                <p>Ventas: {errorVentas}</p>
              )}

              {errorClientes && (
                <p>{errorClientes}</p>
              )}

              <p>
                Los datos anteriores, si están disponibles,
                se conservan hasta la próxima actualización.
              </p>
            </div>

            <button
              type="button"
              className="dashboard-secondary-button"
              onClick={cargar}
              disabled={cargando}
            >
              Reintentar
            </button>
          </div>
        )}

        {/* ESTADÍSTICAS */}

        <section
          className="stats-grid"
          aria-label="Indicadores del negocio"
          aria-busy={cargando}
        >
          {stats.map((stat) => (
            <article
              className="stat-card"
              key={stat.label}
            >
              <div className="stat-top">
                <div className="stat-text">
                  <span className="stat-label">
                    {stat.label}
                  </span>

                  <strong className="stat-value">
                    {stat.value}
                  </strong>
                </div>

                <div className={`stat-icon ${stat.badgeType}`}>
                  <Icono
                    nombre={stat.icon}
                    size={23}
                  />
                </div>
              </div>

              <span
                className={`badge badge-${
                  stat.desactualizado
                    ? "orange"
                    : stat.badgeType
                }`}
              >
                {stat.desactualizado
                  ? "Datos sin actualizar"
                  : stat.badge}
              </span>
            </article>
          ))}
        </section>

        {/* GRÁFICO Y PEDIDOS ACTIVOS */}

        <section
          className={`content-grid ${
            !puedeVerVentas ? "single-column" : ""
          }`}
        >

          {/* GRÁFICO DE VENTAS */}

          {puedeVerVentas && (
            <article className="card chart-card">
              <div className="card-title-row">
                <div>
                  <h3>Ventas de los últimos 7 días</h3>

                  <p>
                    Importes de las ventas pagadas.
                  </p>
                </div>

                <div className="chart-icon">
                  <Icono nombre="grafico" />
                </div>
              </div>

              {!ventasCargadas && cargando ? (
                <EstadoVacio
                  titulo="Cargando ventas"
                  descripcion="Obteniendo información del servidor."
                  icono="reloj"
                >
                  <span className="dashboard-spinner" />
                </EstadoVacio>

              ) : !ventasCargadas ? (
                <EstadoVacio
                  titulo="Ventas no disponibles"
                  descripcion="No se pudo obtener la información de ventas."
                  icono="alerta"
                />

              ) : totalSemana === 0 ? (
                <EstadoVacio
                  titulo="Sin ventas pagadas"
                  descripcion="No hay ventas pagadas con importe positivo en los últimos siete días."
                  icono="grafico"
                />

              ) : (
                <>
                  <div className="chart-summary">
                    <span>Total del periodo</span>

                    <strong>
                      {soles(totalSemana)}
                    </strong>
                  </div>

                  <div
                    className="chart-container"
                    role="img"
                    aria-label={`Gráfico de ventas de los últimos siete días. Total ${soles(totalSemana)}`}
                  >
                    <ResponsiveContainer
                      width="100%"
                      height={245}
                    >
                      <BarChart
                        data={ventasPorDia}
                        margin={{
                          top: 12,
                          right: 8,
                          bottom: 8,
                          left: 0
                        }}
                      >
                        <defs>
                          <linearGradient
                            id="dashboardOrangeBar"
                            x1="0"
                            y1="0"
                            x2="0"
                            y2="1"
                          >
                            <stop
                              offset="0%"
                              stopColor="#F97316"
                            />

                            <stop
                              offset="100%"
                              stopColor="#C62828"
                            />
                          </linearGradient>
                        </defs>

                        <CartesianGrid
                          stroke="#E9E5E1"
                          strokeDasharray="4 4"
                          vertical={false}
                        />

                        <XAxis
                          dataKey="dia"
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fontSize: 12,
                            fill: "#667085"
                          }}
                        />

                        <YAxis
                          width={65}
                          axisLine={false}
                          tickLine={false}
                          tick={{
                            fontSize: 11,
                            fill: "#667085"
                          }}
                          tickFormatter={(valor) =>
                            `S/ ${valor}`
                          }
                        />

                        <Tooltip
                          formatter={(valor) => [
                            soles(valor),
                            "Ventas pagadas"
                          ]}
                          labelFormatter={(dia) =>
                            `Fecha: ${dia}`
                          }
                          cursor={{
                            fill: "#FFF3E8"
                          }}
                          contentStyle={{
                            borderRadius: 10,
                            border: "1px solid #E5E7EB",
                            boxShadow:
                              "0 4px 15px rgba(0,0,0,.08)"
                          }}
                        />

                        <Bar
                          dataKey="ventas"
                          fill="url(#dashboardOrangeBar)"
                          radius={[6, 6, 0, 0]}
                          maxBarSize={38}
                          isAnimationActive={false}
                        />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>

                  <details className="chart-details">
                    <summary>
                      Consultar importes por día
                    </summary>

                    <table className="chart-data-table">
                      <thead>
                        <tr>
                          <th scope="col">Fecha</th>
                          <th scope="col">Ventas</th>
                        </tr>
                      </thead>

                      <tbody>
                        {ventasPorDia.map((dia) => (
                          <tr key={dia.fecha}>
                            <td>{dia.dia}</td>
                            <td>{soles(dia.ventas)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </details>
                </>
              )}
            </article>
          )}

          {/* PEDIDOS ACTIVOS */}

          <article className="card pedidos-card">
            <div className="card-title-row">
              <div>
                <h3>Pedidos activos</h3>

                <p>
                  {pedidosCargados
                    ? `${activos.length} pedidos requieren atención`
                    : "Consultando pedidos"}
                </p>
              </div>

              <span className="active-count">
                {valorPedidos(activos.length)}
              </span>
            </div>

            {!pedidosCargados && cargando ? (
              <EstadoVacio
                titulo="Cargando pedidos"
                descripcion="Obteniendo los pedidos registrados."
                icono="reloj"
              >
                <span className="dashboard-spinner" />
              </EstadoVacio>

            ) : !pedidosCargados ? (
              <EstadoVacio
                titulo="Pedidos no disponibles"
                descripcion="Actualiza los datos para volver a consultar."
                icono="alerta"
              />

            ) : activos.length === 0 ? (
              <EstadoVacio
                titulo="Todo al día"
                descripcion="No hay pedidos pendientes de atención."
                icono="check"
              />

            ) : (
              <>
                <div className="active-order-list">
                  {activosVisibles.map((pedido) => (
                    <button
                      type="button"
                      className="active-order"
                      key={pedido.idPedido}
                      onClick={() =>
                        setSeleccionado(pedido)
                      }
                      aria-label={`Ver detalle de ${formatoOrden(pedido.numOrden)}, ${pedido.cliente}, ${pedido.estado}`}
                    >
                      <div className="active-order-info">
                        <strong className="pedido-id">
                          {formatoOrden(pedido.numOrden)}
                        </strong>

                        <span className="active-client">
                          {pedido.cliente}
                        </span>

                        <span
                          className="active-products"
                          title={detalleTexto(pedido)}
                        >
                          {detalleTexto(pedido) ||
                            "Sin detalle disponible"}
                        </span>

                        <small>
                          {formatoFecha(pedido.fecha)}
                        </small>
                      </div>

                      <div className="active-order-status">
                        <strong>
                          {soles(pedido.total)}
                        </strong>

                        <EstadoPedido
                          estado={pedido.estado}
                        />
                      </div>
                    </button>
                  ))}
                </div>

                {activos.length > 5 && (
                  <button
                    type="button"
                    className="dashboard-text-button"
                    onClick={() =>
                      setMostrarTodosActivos(
                        anterior => !anterior
                      )
                    }
                    aria-expanded={mostrarTodosActivos}
                  >
                    {mostrarTodosActivos
                      ? "Mostrar menos pedidos"
                      : `Ver los ${activos.length} pedidos activos`}
                  </button>
                )}
              </>
            )}
          </article>
        </section>

        {/* TABLA DE PEDIDOS */}

        <section className="card recent-card">
          <div className="card-title-row">
            <div>
              <h3>Historial de pedidos</h3>

              <p>
                Busca y consulta los detalles de cada pedido.
              </p>
            </div>

            <span className="table-count">
              {valorPedidos(pedidos.length)} pedidos
            </span>
          </div>

          {/* FILTROS */}

          <div className="dashboard-filters">
            <div className="dashboard-field">
              <label htmlFor="dashboard-busqueda">
                Buscar pedido
              </label>

              <div className="dashboard-search">
                <Icono nombre="buscar" size={19} />

                <input
                  id="dashboard-busqueda"
                  type="search"
                  placeholder="PED-001, cliente o referencia..."
                  value={busqueda}
                  onChange={(evento) => {
                    setBusqueda(evento.target.value);
                    setPagina(1);
                  }}
                />
              </div>
            </div>

            <div className="dashboard-field">
              <label htmlFor="dashboard-estado">
                Estado
              </label>

              <select
                id="dashboard-estado"
                value={filtroEstado}
                onChange={(evento) => {
                  setFiltroEstado(evento.target.value);
                  setPagina(1);
                }}
              >
                <option value="todos">
                  Todos los estados
                </option>

                <option value="pendiente">
                  Pendiente
                </option>

                <option value="en cocina">
                  En cocina
                </option>

                <option value="listo">
                  Listo
                </option>

                <option value="entregado">
                  Entregado
                </option>

                <option value="cancelado">
                  Cancelado
                </option>
              </select>
            </div>

            <button
              type="button"
              className="dashboard-secondary-button"
              onClick={limpiarFiltros}
              disabled={
                !busqueda &&
                filtroEstado === "todos"
              }
            >
              Limpiar filtros
            </button>
          </div>

          {/* CONTENIDO DE LA TABLA */}

          {!pedidosCargados && cargando ? (
            <EstadoVacio
              titulo="Cargando historial"
              descripcion="Consultando los pedidos registrados."
              icono="reloj"
            >
              <span className="dashboard-spinner" />
            </EstadoVacio>

          ) : !pedidosCargados ? (
            <EstadoVacio
              titulo="Historial no disponible"
              descripcion="No se pudo obtener la información."
              icono="alerta"
            >
              <button
                type="button"
                className="dashboard-secondary-button"
                onClick={cargar}
              >
                Volver a intentar
              </button>
            </EstadoVacio>

          ) : pedidosVisibles.length === 0 ? (
            <EstadoVacio
              titulo={
                pedidos.length === 0
                  ? "Todavía no hay pedidos"
                  : "No se encontraron resultados"
              }
              descripcion={
                pedidos.length === 0
                  ? "Los pedidos registrados aparecerán aquí."
                  : "Prueba con otro término o cambia los filtros."
              }
              icono="buscar"
            >
              {(busqueda ||
                filtroEstado !== "todos") && (
                <button
                  type="button"
                  className="dashboard-secondary-button"
                  onClick={limpiarFiltros}
                >
                  Limpiar filtros
                </button>
              )}
            </EstadoVacio>

          ) : (
            <>
              <div
                className="table-scroll"
                role="region"
                aria-label="Historial de pedidos"
                tabIndex={0}
              >
                <table className="pedidos-table">
                  <thead>
                    <tr>
                      <th scope="col">PEDIDO</th>
                      <th scope="col">CLIENTE</th>
                      <th scope="col">FECHA</th>
                      <th scope="col">TOTAL</th>
                      <th scope="col">ESTADO</th>
                      <th scope="col">ACCIÓN</th>
                    </tr>
                  </thead>

                  <tbody>
                    {pedidosVisibles.map((pedido) => (
                      <tr key={pedido.idPedido}>
                        <td>
                          <strong className="pedido-id">
                            {formatoOrden(pedido.numOrden)}
                          </strong>

                          <small className="table-secondary">
                            {pedido.tipoEntrega ||
                              "Sin tipo de atención"}
                          </small>
                        </td>

                        <td>
                          <strong className="table-client">
                            {pedido.cliente}
                          </strong>

                          <small className="table-secondary">
                            {pedido.referencia ||
                              pedido.nota ||
                              "Sin referencia"}
                          </small>
                        </td>

                        <td className="table-date">
                          {formatoFecha(pedido.fecha)}
                        </td>

                        <td className="table-total">
                          {soles(pedido.total)}
                        </td>

                        <td>
                          <EstadoPedido
                            estado={pedido.estado}
                          />
                        </td>

                        <td>
                          <button
                            type="button"
                            className="dashboard-view-button"
                            onClick={() =>
                              setSeleccionado(pedido)
                            }
                            aria-label={`Ver detalle de ${formatoOrden(pedido.numOrden)}`}
                          >
                            <Icono
                              nombre="ver"
                              size={17}
                            />

                            Ver detalle
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* PAGINACIÓN */}

              <footer className="dashboard-pagination">
                <span aria-live="polite">
                  Mostrando {inicio + 1}–{
                    Math.min(
                      inicio + POR_PAGINA,
                      pedidosFiltrados.length
                    )
                  } de {pedidosFiltrados.length} pedidos
                </span>

                <div className="pagination-controls">
                  <button
                    type="button"
                    disabled={paginaActual <= 1}
                    onClick={() =>
                      setPagina(paginaActual - 1)
                    }
                    aria-label="Página anterior"
                  >
                    <Icono nombre="izquierda" size={17} />
                  </button>

                  <span>
                    Página {paginaActual} de {totalPaginas}
                  </span>

                  <button
                    type="button"
                    disabled={
                      paginaActual >= totalPaginas
                    }
                    onClick={() =>
                      setPagina(paginaActual + 1)
                    }
                    aria-label="Página siguiente"
                  >
                    <Icono nombre="derecha" size={17} />
                  </button>
                </div>
              </footer>
            </>
          )}
        </section>

        {/* AYUDA */}

        <footer className="dashboard-footer">
          <span>
            FOCARELA · Sistema de gestión
          </span>

          <span>
            Actualización automática cada 60 segundos.
            Horario de Perú.
          </span>
        </footer>
      </div>

      {/* MODAL */}

      {seleccionado && (
        <ModalPedido
          pedido={
            pedidos.find(
              pedido =>
                pedido.idPedido === seleccionado.idPedido
            ) || seleccionado
          }
          cerrar={cerrarModal}
        />
      )}
    </main>
  );
}

export default Dashboard;