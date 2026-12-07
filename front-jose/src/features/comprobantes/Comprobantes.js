import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";

import api from "../../services/api/api";
import { listarVentas } from "../../services/api/venta/apiventa";
import "./Comprobante.css";
import UiButton from "../../components/ui/Button";
import UiInput from "../../components/ui/Input";
import DataTable from "../../components/ui/DataTable";
import StatusBadge from "../../components/ui/StatusBadge";
import Loader from "../../components/ui/Loader";
import ErrorMessage from "../../components/ui/ErrorMessage";

// FORMATEAR MONEDA
const soles = (valor) =>
  `S/ ${Number(valor || 0).toFixed(2)}`;

// FORMATEAR NUMERO DE PEDIDO
const formatoOrden = (numero) =>
  numero == null
    ? "Sin número"
    : `PED-${String(numero).padStart(3, "0")}`;

// FORMATEAR FECHA
const formatoFecha = (fecha) => {
  if (!fecha) return "—";

  const partes = String(fecha)
    .substring(0, 10)
    .split("-");

  if (partes.length !== 3) return "—";

  return `${partes[2]}/${partes[1]}/${partes[0]}`;
};

// NORMALIZAR TEXTO
const normalizar = (valor) =>
  String(valor ?? "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

// ICONOS SIN LIBRERIAS
function Icono({ nombre, size = 18 }) {
  const iconos = {
    ver: (
      <>
        <path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" />
        <circle cx="12" cy="12" r="3" />
      </>
    ),

    descargar: (
      <>
        <path d="M12 3v12" />
        <path d="m7 10 5 5 5-5" />
        <path d="M4 16v5h16v-5" />
      </>
    ),

    actualizar: (
      <>
        <path d="M20 7v5h-5" />
        <path d="M4 17v-5h5" />
        <path d="M6 7a8 8 0 0 1 14 5" />
        <path d="M18 17a8 8 0 0 1-14-5" />
      </>
    ),

    buscar: (
      <>
        <circle cx="10.5" cy="10.5" r="6.5" />
        <path d="m16 16 5 5" />
      </>
    ),

    documento: (
      <>
        <path d="M6 3h8l5 5v13H6Z" />
        <path d="M14 3v6h5" />
        <path d="M9 13h7M9 17h7" />
      </>
    ),

    cerrar: (
      <path d="m6 6 12 12M18 6 6 18" />
    ),

    exito: (
      <path d="m5 12 4 4L19 6" />
    ),

    alerta: (
      <>
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v6M12 17h.01" />
      </>
    ),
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
      {iconos[nombre]}
    </svg>
  );
}

// MENSAJES DE ERROR
async function obtenerMensajeError(error) {
  const estado = error.response?.status;
  let datos = error.response?.data;

  if (datos instanceof Blob) {
    try {
      datos = JSON.parse(await datos.text());
    } catch {
      datos = null;
    }
  }

  if (estado === 401) {
    return "Tu sesión ha expirado. Vuelve a iniciar sesión.";
  }

  if (estado === 403) {
    return "No tienes permisos para realizar esta operación.";
  }

  if (estado === 404) {
    return "No se encontró el recurso solicitado.";
  }

  if (estado >= 500) {
    return "Ocurrió un problema en el servidor. Inténtalo nuevamente.";
  }

  if (error.request && !error.response) {
    return "No se pudo conectar con el servidor. Verifica tu conexión.";
  }

  const mensaje =
    datos?.message ||
    datos?.mensaje ||
    error.message;

  return typeof mensaje === "string"
    ? mensaje
    : "Ocurrió un error inesperado.";
}

// COMPONENTE PRINCIPAL
function Comprobantes() {
  const [ventas, setVentas] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState("");
  const [filtroEstado, setFiltroEstado] = useState("todos");
  const [operacion, setOperacion] = useState(null);
  const [errorCarga, setErrorCarga] = useState(false);
  const [mensaje, setMensaje] = useState(null);

  const bloqueoCarga = useRef(false);
  const bloqueoOperacion = useRef(false);

  // CARGAR VENTAS Y COMPROBANTES
  const cargar = useCallback(async () => {
    if (
      bloqueoCarga.current ||
      bloqueoOperacion.current
    ) {
      return;
    }

    bloqueoCarga.current = true;

    setCargando(true);
    setMensaje(null);
    setErrorCarga(false);

    try {
      const resultado = await listarVentas();

      if (!Array.isArray(resultado)) {
        throw new Error(
          "El servidor devolvió un listado de ventas inválido."
        );
      }

      const ventasConComprobante = await Promise.all(
        resultado.map(async (venta) => {
          if (
            normalizar(venta.estadoPago) !== "pagado"
          ) {
            return {
              ...venta,
              comprobante: null,
              estadoDocumento: "pendiente",
            };
          }

          try {
            const { data } = await api.get(
              `/comprobante/venta/${encodeURIComponent(
                venta.idVenta
              )}`
            );

            return {
              ...venta,
              comprobante: data?.idComprobante
                ? data
                : null,

              estadoDocumento: data?.idComprobante
                ? "emitido"
                : "no-emitido",
            };
          } catch (error) {
            return {
              ...venta,
              comprobante: null,

              estadoDocumento:
                error.response?.status === 404
                  ? "no-emitido"
                  : "error",
            };
          }
        })
      );

      // ORDENAR POR FECHA Y NUMERO DE PEDIDO
      ventasConComprobante.sort((a, b) => {
        const diferenciaFecha = String(
          b.fechaVenta || ""
        ).localeCompare(
          String(a.fechaVenta || "")
        );

        if (diferenciaFecha !== 0) {
          return diferenciaFecha;
        }

        return (
          Number(b.numOrden || 0) -
          Number(a.numOrden || 0)
        );
      });

      setVentas(ventasConComprobante);
    } catch (error) {
      setErrorCarga(true);

      setMensaje({
        tipo: "error",
        texto: await obtenerMensajeError(error),
      });
    } finally {
      bloqueoCarga.current = false;
      setCargando(false);
    }
  }, []);

  // CARGA INICIAL
  useEffect(() => {
    cargar();
  }, [cargar]);

  // ABRIR O DESCARGAR COMPROBANTE
  async function abrirComprobante(
    venta,
    descargar = false
  ) {
    if (
      bloqueoOperacion.current ||
      bloqueoCarga.current
    ) {
      return;
    }

    bloqueoOperacion.current = true;

    setMensaje(null);

    setOperacion({
      idVenta: venta.idVenta,
      tipo: descargar ? "descargar" : "ver",
    });

    let ventana = null;
    let url = null;

    try {
      // ABRIR VENTANA ANTES DE LA PETICION
      if (!descargar) {
        ventana = window.open(
          "about:blank",
          "_blank"
        );

        if (!ventana) {
          throw new Error(
            "El navegador bloqueó la ventana. Permite las ventanas emergentes o utiliza Descargar."
          );
        }

        ventana.opener = null;

        ventana.document.title =
          "Cargando comprobante";

        ventana.document.body.textContent =
          "Cargando comprobante PDF...";
      }

      let comprobante = venta.comprobante;

      // CONSULTAR COMPROBANTE SI NO ESTA DISPONIBLE
      if (!comprobante?.idComprobante) {
        const { data } = await api.get(
          `/comprobante/venta/${encodeURIComponent(
            venta.idVenta
          )}`
        );

        comprobante = data;
      }

      if (!comprobante?.idComprobante) {
        throw new Error(
          "Esta venta todavía no tiene un comprobante emitido."
        );
      }

      // OBTENER PDF DEL BACKEND
      const resultado = await api.get(
        `/comprobante/${encodeURIComponent(
          comprobante.idComprobante
        )}/pdf`,
        {
          responseType: "blob",

          headers: {
            Accept: "application/pdf",
          },

          params: descargar
            ? { descargar: true }
            : {},
        }
      );

      const archivo = resultado.data;

      // VALIDAR ARCHIVO
      if (
        !(archivo instanceof Blob) ||
        archivo.size === 0
      ) {
        throw new Error(
          "El servidor devolvió un documento vacío o inválido."
        );
      }

      const encabezado = await archivo
        .slice(0, 5)
        .text();

      if (encabezado !== "%PDF-") {
        throw new Error(
          "El archivo recibido no es un PDF válido."
        );
      }

      const pdf = new Blob([archivo], {
        type: "application/pdf",
      });

      url = URL.createObjectURL(pdf);

      // DESCARGAR PDF
      if (descargar) {
        const link = document.createElement("a");

        const nombreArchivo = [
          venta.numOrden != null
            ? formatoOrden(venta.numOrden)
            : null,

          comprobante.numeroComprobante ||
            comprobante.idComprobante,
        ]
          .filter(Boolean)
          .join("_")
          .replace(/[\\/:*?"<>|]/g, "-");

        link.href = url;
        link.download = `${nombreArchivo}.pdf`;

        document.body.appendChild(link);
        link.click();
        link.remove();

        setMensaje({
          tipo: "exito",
          texto: `La descarga del comprobante de ${formatoOrden(
            venta.numOrden
          )} ha comenzado.`,
        });
      } else {
        // VISUALIZAR PDF
        if (ventana.closed) {
          throw new Error(
            "La ventana del comprobante fue cerrada. Inténtalo nuevamente."
          );
        }

        ventana.location.href = url;

        setMensaje({
          tipo: "exito",
          texto:
            "Comprobante enviado a una nueva pestaña.",
        });
      }

      // ACTUALIZAR INFORMACION
      setVentas((anteriores) =>
        anteriores.map((item) =>
          item.idVenta === venta.idVenta
            ? {
                ...item,
                comprobante,
                estadoDocumento: "emitido",
              }
            : item
        )
      );

      // LIBERAR URL TEMPORAL
      const urlTemporal = url;

      if (descargar) {
        window.setTimeout(
          () => URL.revokeObjectURL(urlTemporal),
          60000
        );
      } else {
        const intervalo = window.setInterval(() => {
          if (ventana.closed) {
            URL.revokeObjectURL(urlTemporal);
            window.clearInterval(intervalo);
          }
        }, 1000);
      }

      url = null;
    } catch (error) {
      if (ventana && !ventana.closed) {
        ventana.close();
      }

      if (url) {
        URL.revokeObjectURL(url);
      }

      setMensaje({
        tipo: "error",
        texto: await obtenerMensajeError(error),
      });
    } finally {
      bloqueoOperacion.current = false;
      setOperacion(null);
    }
  }

  // BUSQUEDA Y FILTROS
  const ventasFiltradas = ventas.filter((venta) => {
    const texto = normalizar(busqueda);

    const coincideBusqueda = [
      formatoOrden(venta.numOrden),
      venta.numOrden,
      venta.comprobante?.numeroComprobante,
      venta.comprobante?.tipoComprobante,
      venta.idVenta,
      venta.fechaVenta,
      formatoFecha(venta.fechaVenta),
      venta.metodoPago,
      venta.estadoPago,
    ].some((valor) =>
      normalizar(valor).includes(texto)
    );

    const coincideEstado =
      filtroEstado === "todos" ||
      normalizar(venta.estadoPago) === filtroEstado;

    return coincideBusqueda && coincideEstado;
  });

  // LIMPIAR FILTROS
  function limpiarFiltros() {
    setBusqueda("");
    setFiltroEstado("todos");
  }

  // ESTADISTICAS
  const emitidos = ventas.filter(
    (venta) =>
      venta.estadoDocumento === "emitido"
  ).length;

  const pendientes = ventas.filter(
    (venta) =>
      normalizar(venta.estadoPago) === "pagado" &&
      venta.estadoDocumento === "no-emitido"
  ).length;

  const sinVerificar = ventas.filter(
    (venta) =>
      venta.estadoDocumento === "error"
  ).length;

  const totalPagado = ventas
    .filter(
      (venta) =>
        normalizar(venta.estadoPago) === "pagado"
    )
    .reduce(
      (total, venta) =>
        total + Number(venta.total || 0),
      0
    );

  const estadosDisponibles = [
    ...new Set(
      ventas
        .map((venta) =>
          normalizar(venta.estadoPago)
        )
        .filter(Boolean)
    ),
  ];

  const resumenDisponible =
    !cargando && !errorCarga;

  return (
    <main className="main-content comprobantes-page">

      {/* ENCABEZADO */}
      <header className="comp-heading">
        <div>
          <p className="comp-eyebrow">
            GESTIÓN DE VENTAS
          </p>

          <h1>Comprobantes</h1>

          <p className="comp-description">
            Consulta y descarga los comprobantes
            de tus pedidos.
          </p>
        </div>

        <UiButton
          type="button"
          className="comp-btn comp-btn-primary"
          onClick={cargar}
          disabled={
            cargando || Boolean(operacion)
          }
        >
          <span
            className={
              cargando ? "comp-spin" : ""
            }
          >
            <Icono nombre="actualizar" />
          </span>

          {cargando
            ? "Actualizando..."
            : "Actualizar"}
        </UiButton>
      </header>

      {/* MENSAJES */}
      {mensaje && (
        <div
          className={`comp-alert comp-alert-${mensaje.tipo}`}
          role={
            mensaje.tipo === "error"
              ? "alert"
              : "status"
          }
        >
          <Icono
            nombre={
              mensaje.tipo === "error"
                ? "alerta"
                : "exito"
            }
          />

          <span>{mensaje.texto}</span>

          <UiButton
            type="button"
            className="comp-close"
            aria-label="Cerrar mensaje"
            onClick={() => setMensaje(null)}
          >
            <Icono nombre="cerrar" />
          </UiButton>
        </div>
      )}

      {/* TARJETAS DE RESUMEN */}
      <section
        className="comp-stats"
        aria-label="Resumen de comprobantes"
      >
        <article className="comp-stat">
          <div>
            <span>Comprobantes emitidos</span>

            <strong>
              {resumenDisponible
                ? emitidos
                : "—"}
            </strong>
          </div>

          <div className="comp-stat-icon comp-icon-green">
            <Icono
              nombre="documento"
              size={24}
            />
          </div>
        </article>

        <article className="comp-stat">
          <div>
            <span>Pendientes de emisión</span>

            <strong>
              {resumenDisponible
                ? pendientes
                : "—"}
            </strong>
          </div>

          <div className="comp-stat-icon comp-icon-orange">
            <Icono
              nombre="alerta"
              size={24}
            />
          </div>
        </article>

        <article className="comp-stat">
          <div>
            <span>Total de ventas pagadas</span>

            <strong>
              {resumenDisponible
                ? soles(totalPagado)
                : "—"}
            </strong>
          </div>

          <div className="comp-stat-icon comp-icon-red">
            S/
          </div>
        </article>
      </section>

      {/* AVISO DE COMPROBANTES SIN VERIFICAR */}
      {resumenDisponible && sinVerificar > 0 && (
        <div
          className="comp-alert comp-alert-warning"
          role="status"
        >
          <Icono nombre="alerta" />

          <span>
            No se pudieron verificar {sinVerificar}{" "}
            comprobantes. Actualiza los datos
            para intentar nuevamente.
          </span>
        </div>
      )}

      {/* LISTADO DE COMPROBANTES */}
      <section
        className="comp-card"
        aria-busy={cargando}
      >
        <div className="comp-card-heading">
          <div>
            <h2>Historial de comprobantes</h2>

            <p aria-live="polite">
              {cargando
                ? "Consultando registros..."
                : errorCarga
                  ? "No se pudieron consultar los registros."
                  : `${ventasFiltradas.length} de ${ventas.length} registros`}
            </p>
          </div>
        </div>

        {/* BUSCADOR Y FILTROS */}
        <div className="comp-toolbar">
          <div className="comp-search">
            <Icono nombre="buscar" />

            <UiInput
              type="search"
              placeholder="Buscar PED-001, comprobante, fecha..."
              aria-label="Buscar pedido o comprobante"
              value={busqueda}
              onChange={(evento) =>
                setBusqueda(evento.target.value)
              }
            />
          </div>

          <select
            className="comp-select"
            aria-label="Filtrar por estado de pago"
            value={filtroEstado}
            onChange={(evento) =>
              setFiltroEstado(
                evento.target.value
              )
            }
          >
            <option value="todos">
              Todos los estados
            </option>

            {estadosDisponibles.map(
              (estado) => (
                <option
                  key={estado}
                  value={estado}
                >
                  {estado.charAt(0).toUpperCase() +
                    estado.slice(1)}
                </option>
              )
            )}
          </select>

          {(busqueda ||
            filtroEstado !== "todos") && (
            <UiButton
              type="button"
              className="comp-btn comp-btn-neutral"
              onClick={limpiarFiltros}
            >
              <Icono nombre="cerrar" />

              Limpiar filtros
            </UiButton>
          )}
        </div>

        {/* TABLA */}
        <div
          className="comp-table-scroll"
          tabIndex={0}
          role="region"
          aria-label="Tabla de comprobantes"
        >
          <DataTable className="comp-table">
            <thead>
              <tr>
                <th scope="col">
                  PEDIDO / COMPROBANTE
                </th>

                <th scope="col">FECHA</th>

                <th scope="col">TOTAL</th>

                <th scope="col">
                  MÉTODO DE PAGO
                </th>

                <th scope="col">ESTADO</th>

                <th scope="col">ACCIONES</th>
              </tr>
            </thead>

            <tbody>
              {cargando ? (
                <tr>
                  <td colSpan={6}>
                      <Loader
                        as="div"
                      className="comp-empty"
                      role="status"
                    >
                      <div
                        className="comp-spinner"
                        aria-hidden="true"
                      />

                      <h3>
                        Cargando comprobantes
                      </h3>

                      <p>
                        Consultando información
                        del servidor.
                      </p>
                    </Loader>
                  </td>
                </tr>
              ) : errorCarga ? (
                <tr>
                  <td colSpan={6}>
                      <ErrorMessage as="div" className="comp-empty" role="alert">
                      <Icono
                        nombre="alerta"
                        size={36}
                      />

                      <h3>
                        No se pudieron cargar
                        los registros
                      </h3>

                      <p>
                        Verifica tu conexión
                        e inténtalo nuevamente.
                      </p>

                      <UiButton
                        type="button"
                        className="comp-btn comp-btn-primary"
                        onClick={cargar}
                      >
                        <Icono nombre="actualizar" />

                        Reintentar
                      </UiButton>
                    </ErrorMessage>
                  </td>
                </tr>
              ) : ventasFiltradas.length === 0 ? (
                <tr>
                  <td colSpan={6}>
                    <div className="comp-empty">
                      <Icono
                        nombre="documento"
                        size={42}
                      />

                      <h3>
                        {ventas.length === 0
                          ? "No hay ventas registradas"
                          : "No se encontraron resultados"}
                      </h3>

                      <p>
                        {ventas.length === 0
                          ? "Los comprobantes aparecerán aquí cuando registres ventas."
                          : "Prueba con otro número de pedido o limpia los filtros."}
                      </p>

                      {ventas.length > 0 && (
                        <UiButton
                          type="button"
                          className="comp-btn comp-btn-neutral"
                          onClick={limpiarFiltros}
                        >
                          Limpiar filtros
                        </UiButton>
                      )}
                    </div>
                  </td>
                </tr>
              ) : (
                ventasFiltradas.map((venta) => {
                  const pagado =
                    normalizar(
                      venta.estadoPago
                    ) === "pagado";

                  const cancelado =
                    normalizar(
                      venta.estadoPago
                    ) === "cancelado";

                  const emitido =
                    venta.estadoDocumento ===
                    "emitido";

                  const errorDocumento =
                    venta.estadoDocumento ===
                    "error";

                  const procesando =
                    operacion?.idVenta ===
                    venta.idVenta;

                  const puedeAbrir =
                    pagado &&
                    (emitido || errorDocumento);

                  const numeroPedido =
                    formatoOrden(venta.numOrden);

                  const numeroComprobante =
                    venta.comprobante
                      ?.numeroComprobante;

                  return (
                    <tr key={venta.idVenta}>

                      {/* NUMERO DE PEDIDO */}
                      <td>
                        <div className="comp-document">
                          <div className="comp-document-icon">
                            <Icono
                              nombre="documento"
                              size={21}
                            />
                          </div>

                          <div className="comp-document-info">
                            <strong className="comp-order-number">
                              {numeroPedido}
                            </strong>

                            <small className="comp-document-number">
                              {numeroComprobante ||
                                (errorDocumento
                                  ? "Comprobante sin verificar"
                                  : emitido
                                    ? "Número no disponible"
                                    : "Comprobante sin emitir")}
                            </small>

                            <span className="comp-document-type">
                              {venta.comprobante
                                ?.tipoComprobante ||
                                "Comprobante de venta"}
                            </span>
                          </div>
                        </div>
                      </td>

                      {/* FECHA */}
                      <td className="comp-date">
                        {formatoFecha(
                          venta.fechaVenta
                        )}
                      </td>

                      {/* TOTAL */}
                      <td className="comp-total">
                        {soles(venta.total)}
                      </td>

                      {/* METODO DE PAGO */}
                      <td>
                        <span className="comp-payment">
                          {venta.metodoPago || "—"}
                        </span>
                      </td>

                      {/* ESTADO */}
                      <td>
                        <div className="comp-status-group">
                          <StatusBadge
                            className={`comp-status ${
                              pagado
                                ? "comp-status-paid"
                                : cancelado
                                  ? "comp-status-cancelled"
                                  : "comp-status-pending"
                            }`}
                          >
                            <span className="comp-status-dot" />

                            {venta.estadoPago ||
                              "Sin estado"}
                          </StatusBadge>

                          <small>
                            {emitido
                              ? "Documento disponible"
                              : errorDocumento
                                ? "Error de consulta"
                                : cancelado
                                  ? "Venta cancelada"
                                  : pagado
                                    ? "Pendiente de emisión"
                                    : "Pago no confirmado"}
                          </small>
                        </div>
                      </td>

                      {/* ACCIONES */}
                      <td>
                        {puedeAbrir ? (
                          <div className="comp-actions">
                            <UiButton
                              type="button"
                              className="comp-btn comp-btn-view"
                              disabled={
                                Boolean(operacion)
                              }
                              onClick={() =>
                                abrirComprobante(
                                  venta
                                )
                              }
                              title="Abrir PDF en una nueva pestaña"
                              aria-label={`Ver PDF de ${
                                numeroComprobante ||
                                numeroPedido
                              }`}
                            >
                              {procesando &&
                              operacion.tipo ===
                                "ver" ? (
                                <span className="comp-spin">
                                  <Icono nombre="actualizar" />
                                </span>
                              ) : (
                                <Icono nombre="ver" />
                              )}

                              {procesando &&
                              operacion.tipo ===
                                "ver"
                                ? "Abriendo..."
                                : "Ver PDF"}
                            </UiButton>

                            <UiButton
                              type="button"
                              className="comp-btn comp-btn-download"
                              disabled={
                                Boolean(operacion)
                              }
                              onClick={() =>
                                abrirComprobante(
                                  venta,
                                  true
                                )
                              }
                              title="Descargar comprobante PDF"
                              aria-label={`Descargar PDF de ${
                                numeroComprobante ||
                                numeroPedido
                              }`}
                            >
                              {procesando &&
                              operacion.tipo ===
                                "descargar" ? (
                                <span className="comp-spin">
                                  <Icono nombre="actualizar" />
                                </span>
                              ) : (
                                <Icono nombre="descargar" />
                              )}

                              {procesando &&
                              operacion.tipo ===
                                "descargar"
                                ? "Descargando..."
                                : "Descargar"}
                            </UiButton>
                          </div>
                        ) : (
                          <span className="comp-unavailable">
                            {cancelado
                              ? "Venta cancelada"
                              : pagado
                                ? "Pendiente de emisión"
                                : "Pago no confirmado"}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </DataTable>
        </div>

        {/* INFORMACION ADICIONAL */}
        <footer className="comp-footer">
          <Icono
            nombre="alerta"
            size={17}
          />

          <span>
            La numeración de pedidos se reinicia
            diariamente. Los comprobantes conservan
            su numeración propia y son generados
            por el backend.
          </span>
        </footer>
      </section>
    </main>
  );
}

export default Comprobantes;
