import React, {
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

import './Caja.css';

import {
  listarCajas,
  crearCaja
} from '../../api/caja/apicaja';

import { listarVentas } from '../../api/venta/apiventa';
import { listarGastos } from '../../api/gasto/apigasto';
import { useAuth } from '../../context/AuthContext';

const normalizar = valor =>
  String(valor ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const fechaLima = () =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());

const obtenerFecha = fecha => {
  if (!fecha) return '';

  const texto = String(fecha);

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return texto;
  }

  if (
    /^\d{4}-\d{2}-\d{2}T/.test(texto) &&
    !/(Z|[+-]\d{2}:?\d{2})$/.test(texto)
  ) {
    return texto.slice(0, 10);
  }

  const fechaValida = new Date(texto);

  if (Number.isNaN(fechaValida.getTime())) {
    return '';
  }

  return new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(fechaValida);
};

const formatoFecha = fecha => {
  const valor = obtenerFecha(fecha);

  if (!valor) return 'Sin fecha';

  const [anio, mes, dia] = valor.split('-');

  return `${dia}/${mes}/${anio}`;
};

const formatoHora = fecha => {
  if (!fecha) return '—';

  const texto = String(fecha);

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return '—';
  }

  if (
    /^\d{4}-\d{2}-\d{2}T/.test(texto) &&
    !/(Z|[+-]\d{2}:?\d{2})$/.test(texto)
  ) {
    return texto.slice(11, 16);
  }

  const fechaValida = new Date(texto);

  if (Number.isNaN(fechaValida.getTime())) {
    return '—';
  }

  return fechaValida.toLocaleTimeString('es-PE', {
    timeZone: 'America/Lima',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false
  });
};

const soles = valor => {
  if (
    valor == null ||
    !Number.isFinite(Number(valor))
  ) {
    return '—';
  }

  return `S/ ${Number(valor).toFixed(2)}`;
};

const formatoOrden = numero =>
  numero == null
    ? 'Sin número'
    : `PED-${String(numero).padStart(3, '0')}`;

const sumarMontos = valores =>
  valores.reduce(
    (total, valor) =>
      total + Math.round(Number(valor) * 100),
    0
  ) / 100;

function validarLista(respuesta) {
  const datos = respuesta?.data ?? respuesta;

  if (!Array.isArray(datos)) {
    throw new Error('El servidor devolvió datos inválidos.');
  }

  return datos;
}

function validarMonto(valor) {
  if (
    valor == null ||
    valor === '' ||
    !Number.isFinite(Number(valor)) ||
    Number(valor) < 0
  ) {
    throw new Error('Se encontraron importes inválidos.');
  }

  return Number(valor);
}

function validarRespuesta(respuesta) {
  const datos = respuesta?.data ?? respuesta;

  if (
    normalizar(datos?.type) === 'error' ||
    datos?.success === false
  ) {
    throw new Error(
      Array.isArray(datos.listMessage)
        ? datos.listMessage.join(' ')
        : datos.message || 'No se pudo registrar el cierre.'
    );
  }

  return datos;
}

function mensajeError(error) {
  const estado = error?.response?.status;

  if (estado === 401) {
    return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
  }

  if (estado === 403) {
    return 'No tienes permisos para realizar esta operación.';
  }

  if (estado === 409) {
    return 'Ya existe un cierre o un conflicto con los datos registrados.';
  }

  if (error?.request && !error?.response) {
    return 'No se pudo establecer conexión con el servidor.';
  }

  return error?.message || 'Ocurrió un error inesperado.';
}

function normalizarMetodo(metodo) {
  const valor = normalizar(metodo);

  if (valor === 'efectivo') {
    return 'Efectivo';
  }

  if (
    ['yape', 'plin', 'yape/plin', 'yape / plin'].includes(valor)
  ) {
    return 'Yape/Plin';
  }

  if (valor === 'tarjeta') {
    return 'Tarjeta';
  }

  return String(metodo || '').trim() || 'Sin especificar';
}

function calcularMetodos(movimientos) {
  const metodos = new Map([
    ['Efectivo', 0],
    ['Yape/Plin', 0],
    ['Tarjeta', 0]
  ]);

  movimientos.forEach(movimiento => {
    const metodo = movimiento.metodo;

    metodos.set(
      metodo,
      sumarMontos([
        metodos.get(metodo) || 0,
        movimiento.monto
      ])
    );
  });

  return Array.from(
    metodos,
    ([nombre, monto]) => ({ nombre, monto })
  );
}

function estaCerrada(caja) {
  return (
    caja.estado === true ||
    caja.estado === 1 ||
    normalizar(caja.estado) === 'true' ||
    normalizar(caja.estado) === '1' ||
    normalizar(caja.estado) === 'cerrado'
  );
}

function Caja() {
  const { usuario } = useAuth();

  const rol = String(usuario?.rol || '')
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, '');

  const esAdmin = [
    'ADMIN',
    'ADMINISTRADOR'
  ].includes(rol);

  const puedeConsultarCaja =
    esAdmin || rol === 'CAJERO';

  const [hoy, setHoy] = useState(fechaLima);

  const [movimientos, setMovimientos] = useState([]);
  const [cierresHistoricos, setCierresHistoricos] = useState([]);
  const [totalGastosHoy, setTotalGastosHoy] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [cerrando, setCerrando] = useState(false);

  const [ventasCargadas, setVentasCargadas] = useState(false);
  const [cierresCargados, setCierresCargados] = useState(false);

  const [errorVentas, setErrorVentas] = useState('');
  const [errorGastos, setErrorGastos] = useState('');
  const [errorCierres, setErrorCierres] = useState('');

  const [mensaje, setMensaje] = useState(null);
  const [ultimaActualizacion, setUltimaActualizacion] = useState(null);

  const [busqueda, setBusqueda] = useState('');
  const [filtroMetodo, setFiltroMetodo] = useState('todos');

  const [confirmarCierre, setConfirmarCierre] = useState(false);

  const bloqueoCarga = useRef(false);
  const bloqueoCierre = useRef(false);
  const fechaCargada = useRef(null);
  const modalRef = useRef(null);

  const cargarDatos = useCallback(async () => {
    if (
      !puedeConsultarCaja ||
      bloqueoCarga.current
    ) {
      return;
    }

    bloqueoCarga.current = true;

    setCargando(true);

    const fechaActual = fechaLima();

    setHoy(fechaActual);

    if (fechaCargada.current !== fechaActual) {
      setMovimientos([]);
      setTotalGastosHoy(null);
      setVentasCargadas(false);
      fechaCargada.current = fechaActual;
    }

    try {
      const resultados = await Promise.allSettled([
        Promise.resolve().then(listarVentas),

        Promise.resolve().then(listarCajas),

        esAdmin
          ? Promise.resolve().then(listarGastos)
          : Promise.resolve(null)
      ]);

      const [
        resultadoVentas,
        resultadoCajas,
        resultadoGastos
      ] = resultados;

      // Ventas pagadas del día.

      try {
        if (resultadoVentas.status === 'rejected') {
          throw resultadoVentas.reason;
        }

        const ventas = validarLista(
          resultadoVentas.value
        );

        const ventasHoy = ventas
          .filter(venta =>
            obtenerFecha(venta.fechaVenta) === fechaActual &&
            normalizar(venta.estadoPago) === 'pagado'
          )
          .map(venta => ({
            id: venta.idVenta,

            numeroPedido: formatoOrden(
              venta.numOrden
            ),

            fecha: venta.fechaVenta,

            hora: formatoHora(
              venta.fechaVenta
            ),

            concepto: 'Venta de pedido',

            metodo: normalizarMetodo(
              venta.metodoPago
            ),

            monto: validarMonto(
              venta.total
            )
          }))
          .sort((a, b) =>
            String(b.fecha).localeCompare(
              String(a.fecha)
            )
          );

        setMovimientos(ventasHoy);
        setVentasCargadas(true);
        setErrorVentas('');

      } catch (error) {
        setErrorVentas(mensajeError(error));
      }

      // Historial de cierres.

      try {
        if (resultadoCajas.status === 'rejected') {
          throw resultadoCajas.reason;
        }

        const cajas = validarLista(
          resultadoCajas.value
        );

        setCierresHistoricos(
          [...cajas].sort((a, b) =>
            String(b.fecha || '').localeCompare(
              String(a.fecha || '')
            )
          )
        );

        setCierresCargados(true);
        setErrorCierres('');

      } catch (error) {
        setErrorCierres(mensajeError(error));
      }

      // Egresos del día.

      if (esAdmin) {
        try {
          if (resultadoGastos.status === 'rejected') {
            throw resultadoGastos.reason;
          }

          const gastos = validarLista(
            resultadoGastos.value
          );

          const gastosHoy = gastos.filter(
            gasto =>
              obtenerFecha(gasto.fecha) === fechaActual
          );

          const total = sumarMontos(
            gastosHoy.map(gasto =>
              validarMonto(gasto.monto)
            )
          );

          setTotalGastosHoy(total);
          setErrorGastos('');

        } catch (error) {
          setTotalGastosHoy(null);
          setErrorGastos(mensajeError(error));
        }

      } else {
        setTotalGastosHoy(null);
        setErrorGastos('');
      }

      setUltimaActualizacion(new Date());

    } finally {
      bloqueoCarga.current = false;
      setCargando(false);
    }

  }, [esAdmin, puedeConsultarCaja]);

  useEffect(() => {
    if (!puedeConsultarCaja) return;

    cargarDatos();

    const actualizar = () => {
      if (
        !document.hidden &&
        !bloqueoCierre.current
      ) {
        cargarDatos();
      }
    };

    const intervalo = window.setInterval(
      actualizar,
      60000
    );

    window.addEventListener(
      'focarela:pedidos-actualizados',
      actualizar
    );

    return () => {
      window.clearInterval(intervalo);

      window.removeEventListener(
        'focarela:pedidos-actualizados',
        actualizar
      );
    };

  }, [cargarDatos, puedeConsultarCaja]);

  // Indicadores de caja.

  const ingresosHoy = sumarMontos(
    movimientos.map(movimiento => movimiento.monto)
  );

  const ventasHoy = movimientos.length;

  const ticketPromedio =
    ventasHoy > 0
      ? ingresosHoy / ventasHoy
      : 0;

  const saldoFinal =
    ventasCargadas && totalGastosHoy !== null
      ? sumarMontos([
          ingresosHoy,
          -totalGastosHoy
        ])
      : null;

  const metodos = calcularMetodos(movimientos);

  const cierreHoy = cierresHistoricos.find(
    caja =>
      obtenerFecha(caja.fecha) === hoy &&
      estaCerrada(caja)
  );

  const hayErrores = Boolean(
    errorVentas ||
    errorGastos ||
    errorCierres
  );

  const puedeCerrar =
    esAdmin &&
    Boolean(usuario?.idUsuario) &&
    ventasCargadas &&
    cierresCargados &&
    totalGastosHoy !== null &&
    !hayErrores &&
    !cierreHoy &&
    !cargando &&
    !cerrando &&
    (
      ventasHoy > 0 ||
      totalGastosHoy > 0
    );

  // Búsqueda y filtros.

  const movimientosFiltrados = movimientos.filter(
    movimiento => {
      const coincideBusqueda = [
        movimiento.numeroPedido,
        movimiento.concepto,
        movimiento.metodo
      ].some(valor =>
        normalizar(valor).includes(
          normalizar(busqueda)
        )
      );

      const coincideMetodo =
        filtroMetodo === 'todos' ||
        movimiento.metodo === filtroMetodo;

      return coincideBusqueda && coincideMetodo;
    }
  );

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroMetodo('todos');
  };

  // Control accesible del modal.

  useEffect(() => {
    if (!confirmarCierre) return;

    const modal = modalRef.current;
    const elementoAnterior = document.activeElement;

    if (!modal) return;

    modal.showModal();

    return () => {
      if (modal.open) {
        modal.close();
      }

      if (elementoAnterior?.isConnected) {
        elementoAnterior.focus();
      }
    };

  }, [confirmarCierre]);

  // Registrar cierre diario.

  const cerrarCaja = async () => {
    if (
      !puedeCerrar ||
      bloqueoCierre.current
    ) {
      return;
    }

    if (fechaLima() !== hoy) {
      setConfirmarCierre(false);

      setMensaje({
        tipo: 'error',
        texto: 'La fecha ha cambiado. Actualiza los datos antes de cerrar la caja.'
      });

      await cargarDatos();
      return;
    }

    bloqueoCierre.current = true;

    setCerrando(true);
    setMensaje(null);

    try {
      // Verificar nuevamente si existe un cierre.

      const cajasActuales = validarLista(
        await listarCajas()
      );

      const existeCierre = cajasActuales.some(
        caja =>
          obtenerFecha(caja.fecha) === hoy &&
          estaCerrada(caja)
      );

      if (existeCierre) {
        setConfirmarCierre(false);

        setMensaje({
          tipo: 'error',
          texto: 'La caja de hoy ya fue cerrada.'
        });

        await cargarDatos();
        return;
      }

      // Consultar los importes actuales antes de guardar.

      const [ventasActuales, gastosActuales] =
        await Promise.all([
          listarVentas(),
          listarGastos()
        ]);

      const ventasPagadas = validarLista(
        ventasActuales
      ).filter(venta =>
        obtenerFecha(venta.fechaVenta) === hoy &&
        normalizar(venta.estadoPago) === 'pagado'
      );

      const gastosDelDia = validarLista(
        gastosActuales
      ).filter(gasto =>
        obtenerFecha(gasto.fecha) === hoy
      );

      const ingresosActuales = sumarMontos(
        ventasPagadas.map(venta =>
          validarMonto(venta.total)
        )
      );

      const egresosActuales = sumarMontos(
        gastosDelDia.map(gasto =>
          validarMonto(gasto.monto)
        )
      );

      if (
        ingresosActuales !== ingresosHoy ||
        egresosActuales !== totalGastosHoy ||
        ventasPagadas.length !== ventasHoy ||
        fechaLima() !== hoy
      ) {
        setConfirmarCierre(false);

        setMensaje({
          tipo: 'error',
          texto: 'Los movimientos han cambiado. Revisa los nuevos importes antes de confirmar el cierre.'
        });

        await cargarDatos();
        return;
      }

      const respuesta = await crearCaja({
        idUsuario: usuario.idUsuario,
        fecha: hoy,
        totalIngresos: ingresosActuales,
        totalEgresos: egresosActuales,

        saldoFinal: sumarMontos([
          ingresosActuales,
          -egresosActuales
        ]),

        estado: true
      });

      validarRespuesta(respuesta);

      setConfirmarCierre(false);

      // Impide volver a cerrar hasta verificar el historial.

      setCierresCargados(false);

      setMensaje({
        tipo: 'exito',
        texto: 'El cierre de caja diario se registró correctamente.'
      });

      await cargarDatos();

    } catch (error) {
      setConfirmarCierre(false);

      setMensaje({
        tipo: 'error',
        texto:
          'No se pudo confirmar el cierre. ' +
          mensajeError(error) +
          ' Verifica el historial antes de volver a intentarlo.'
      });

      setCierresCargados(false);

      await cargarDatos();

    } finally {
      bloqueoCierre.current = false;
      setCerrando(false);
    }
  };

  if (!puedeConsultarCaja) {
    return (
      <main className="caja-page">
        <section className="caja-card">
          <h1>Acceso no disponible</h1>

          <p>
            No tienes permisos para consultar
            el módulo de caja.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="caja-page">

      {/* ENCABEZADO */}

      <header className="caja-header">
        <div>
          <span className="caja-eyebrow">
            GESTIÓN FINANCIERA
          </span>

          <h1>Control de caja</h1>

          <p>
            Consulta los ingresos, egresos y cierres
            diarios de FOCARELA.
          </p>

          <span className="caja-fecha">
            {formatoFecha(hoy)}
          </span>
        </div>

        <button
          type="button"
          className="caja-btn caja-btn-secondary"
          onClick={cargarDatos}
          disabled={cargando || cerrando}
        >
          <span aria-hidden="true">↻</span>

          {cargando
            ? 'Actualizando...'
            : 'Actualizar datos'}
        </button>
      </header>

      {/* ESTADO DE ACTUALIZACIÓN */}

      <div
        className="caja-update"
        role="status"
      >
        <span
          className={`caja-dot ${
            cargando
              ? 'cargando'
              : hayErrores
                ? 'advertencia'
                : 'conectado'
          }`}
          aria-hidden="true"
        />

        {cargando
          ? 'Consultando información del servidor...'
          : hayErrores
            ? 'Información parcialmente disponible'
            : ultimaActualizacion
              ? `Última consulta: ${
                  ultimaActualizacion.toLocaleTimeString(
                    'es-PE',
                    {
                      timeZone: 'America/Lima',
                      hour: '2-digit',
                      minute: '2-digit',
                      second: '2-digit',
                      hour12: false
                    }
                  )
                }`
              : 'Sin actualizar'}
      </div>

      {/* MENSAJES DE OPERACIONES */}

      {mensaje && (
        <div
          className={`caja-alert ${mensaje.tipo}`}
          role={mensaje.tipo === 'error' ? 'alert' : 'status'}
        >
          <div>
            <strong>
              {mensaje.tipo === 'exito'
                ? 'Operación completada'
                : 'Revisa la operación'}
            </strong>

            <p>{mensaje.texto}</p>
          </div>

          <button
            type="button"
            className="caja-alert-close"
            onClick={() => setMensaje(null)}
            aria-label="Cerrar mensaje"
          >
            ×
          </button>
        </div>
      )}

      {/* ERRORES DE CONSULTA */}

      {hayErrores && (
        <div
          className="caja-alert error"
          role="alert"
        >
          <div>
            <strong>
              No se pudo actualizar toda la información
            </strong>

            {errorVentas && (
              <p>Ventas: {errorVentas}</p>
            )}

            {errorGastos && (
              <p>Egresos: {errorGastos}</p>
            )}

            {errorCierres && (
              <p>Cierres: {errorCierres}</p>
            )}

            <p>
              El cierre permanece deshabilitado hasta
              verificar todos los datos.
            </p>
          </div>

          <button
            type="button"
            className="caja-btn caja-btn-secondary"
            onClick={cargarDatos}
            disabled={cargando || cerrando}
          >
            Reintentar
          </button>
        </div>
      )}

      {/* INDICADORES */}

      <section
        className="caja-stats"
        aria-label="Indicadores financieros del día"
        aria-busy={cargando}
      >

        <article className="caja-stat-card">
          <p className="caja-stat-label">
            Ingresos de hoy
          </p>

          <strong className="caja-stat-value verde">
            {ventasCargadas
              ? soles(ingresosHoy)
              : '—'}
          </strong>

          <span className="caja-stat-sub">
            {errorVentas
              ? 'Datos sin actualizar'
              : 'Ventas pagadas'}
          </span>
        </article>

        <article className="caja-stat-card">
          <p className="caja-stat-label">
            Egresos de hoy
          </p>

          <strong className="caja-stat-value rojo">
            {soles(totalGastosHoy)}
          </strong>

          <span className="caja-stat-sub">
            {!esAdmin
              ? 'Consulta restringida'
              : totalGastosHoy === null
                ? 'Datos no disponibles'
                : 'Gastos registrados'}
          </span>
        </article>

        <article className="caja-stat-card">
          <p className="caja-stat-label">
            Saldo neto del día
          </p>

          <strong
            className={`caja-stat-value ${
              saldoFinal === null
                ? ''
                : saldoFinal < 0
                  ? 'rojo'
                  : 'verde'
            }`}
          >
            {soles(saldoFinal)}
          </strong>

          <span className="caja-stat-sub">
            Ingresos menos egresos
          </span>
        </article>

        <article className="caja-stat-card">
          <p className="caja-stat-label">
            Ventas pagadas
          </p>

          <strong className="caja-stat-value">
            {ventasCargadas ? ventasHoy : '—'}
          </strong>

          <span className="caja-stat-sub">
            Operaciones del día
          </span>
        </article>

        <article className="caja-stat-card">
          <p className="caja-stat-label">
            Ticket promedio
          </p>

          <strong className="caja-stat-value">
            {ventasCargadas
              ? soles(ticketPromedio)
              : '—'}
          </strong>

          <span className="caja-stat-sub">
            Importe promedio por venta
          </span>
        </article>

      </section>

      {/* MEDIOS DE PAGO Y OPERACIONES */}

      <section className="caja-grid">

        <article className="caja-card">

          <div className="caja-card-heading">
            <h3>Ingresos por medio de pago</h3>

            <p>
              Distribución de las ventas pagadas.
            </p>
          </div>

          {!ventasCargadas ? (
            <p className="caja-empty">
              {cargando
                ? 'Cargando medios de pago...'
                : 'Información no disponible.'}
            </p>
          ) : (
            <div className="metodo-lista">

              {metodos.map(metodo => {
                const porcentaje =
                  ingresosHoy > 0
                    ? metodo.monto / ingresosHoy * 100
                    : 0;

                return (
                  <div
                    className="metodo-item"
                    key={metodo.nombre}
                  >
                    <div className="metodo-info">
                      <span>{metodo.nombre}</span>

                      <strong>
                        {soles(metodo.monto)}
                      </strong>
                    </div>

                    <div
                      className="metodo-barra"
                      role="progressbar"
                      aria-label={metodo.nombre}
                      aria-valuemin={0}
                      aria-valuemax={100}
                      aria-valuenow={Math.round(porcentaje)}
                    >
                      <div
                        className="metodo-progreso"
                        style={{
                          width: `${porcentaje}%`
                        }}
                      />
                    </div>

                    <small className="metodo-porcentaje">
                      {porcentaje.toFixed(1)}%
                      de los ingresos
                    </small>
                  </div>
                );
              })}

              <div className="metodo-total">
                <span>Total de ingresos</span>

                <strong>
                  {soles(ingresosHoy)}
                </strong>
              </div>

            </div>
          )}

        </article>

        <article className="caja-card">

          <div className="caja-card-heading">
            <h3>Operaciones de caja</h3>

            <p>
              Registra el balance financiero del día.
            </p>
          </div>

          <div className="caja-estado-panel">
            <span>Estado del cierre diario</span>

            <strong
              className={`caja-estado ${
                cierreHoy ? 'cerrado' : 'pendiente'
              }`}
            >
              {!cierresCargados
                ? 'Sin verificar'
                : cierreHoy
                  ? 'Cerrado'
                  : 'Pendiente de cierre'}
            </strong>
          </div>

          <div className="caja-resumen">

            <div>
              <span>Ingresos</span>

              <strong>
                {ventasCargadas
                  ? soles(ingresosHoy)
                  : '—'}
              </strong>
            </div>

            <div>
              <span>Egresos</span>

              <strong>
                {soles(totalGastosHoy)}
              </strong>
            </div>

            <div className="caja-resumen-total">
              <span>Saldo neto</span>

              <strong>
                {soles(saldoFinal)}
              </strong>
            </div>

          </div>

          <button
            type="button"
            className="cierre-btn"
            disabled={!puedeCerrar}
            onClick={() => {
              setMensaje(null);
              setConfirmarCierre(true);
            }}
          >
            {cerrando
              ? 'Registrando cierre...'
              : cierreHoy
                ? 'Caja cerrada'
                : 'Realizar cierre diario'}
          </button>

          <p className="cierre-nota">
            {!esAdmin
              ? 'El administrador debe realizar el cierre porque tiene acceso a los egresos.'
              : cierreHoy
                ? 'Ya existe un cierre registrado para esta fecha.'
                : cargando
                  ? 'Espera mientras se actualiza la información.'
                  : hayErrores || !cierresCargados
                    ? 'Verifica la información antes de realizar el cierre.'
                    : ventasHoy === 0 && totalGastosHoy === 0
                      ? 'No hay ingresos ni egresos registrados hoy.'
                      : 'Revisa los importes antes de confirmar. Solo se permite un cierre diario.'}
          </p>

        </article>

      </section>

      {/* MOVIMIENTOS */}

      <section className="caja-card caja-movimientos">

        <div className="caja-card-heading caja-heading-row">

          <div>
            <h3>Ventas pagadas de hoy</h3>

            <p>
              Consulta los ingresos registrados
              durante el día.
            </p>
          </div>

          <span className="caja-contador">
            {ventasCargadas
              ? `${ventasHoy} ventas`
              : 'Sin verificar'}
          </span>

        </div>

        <div className="caja-filtros">

          <div className="caja-field">
            <label htmlFor="caja-busqueda">
              Buscar movimiento
            </label>

            <input
              id="caja-busqueda"
              type="search"
              placeholder="PED-001, medio de pago..."
              value={busqueda}
              onChange={evento =>
                setBusqueda(evento.target.value)
              }
            />
          </div>

          <div className="caja-field">
            <label htmlFor="caja-metodo">
              Medio de pago
            </label>

            <select
              id="caja-metodo"
              value={filtroMetodo}
              onChange={evento =>
                setFiltroMetodo(evento.target.value)
              }
            >
              <option value="todos">
                Todos los medios
              </option>

              {metodos.map(metodo => (
                <option
                  key={metodo.nombre}
                  value={metodo.nombre}
                >
                  {metodo.nombre}
                </option>
              ))}
            </select>
          </div>

          <button
            type="button"
            className="caja-btn caja-btn-secondary"
            onClick={limpiarFiltros}
            disabled={
              !busqueda &&
              filtroMetodo === 'todos'
            }
          >
            Limpiar filtros
          </button>

        </div>

        {!ventasCargadas ? (
          <div className="caja-empty" role="status">
            <strong>
              {cargando
                ? 'Cargando movimientos...'
                : 'Movimientos no disponibles'}
            </strong>

            <p>
              {cargando
                ? 'Obteniendo información del servidor.'
                : 'Actualiza los datos para volver a consultar.'}
            </p>
          </div>
        ) : (
          <>
            <div
              className="caja-table-scroll"
              role="region"
              aria-label="Ventas pagadas del día"
              tabIndex={0}
            >
              <table className="movimientos-table">

                <thead>
                  <tr>
                    <th scope="col">HORA</th>
                    <th scope="col">PEDIDO</th>
                    <th scope="col">CONCEPTO</th>
                    <th scope="col">MEDIO DE PAGO</th>
                    <th scope="col">INGRESO</th>
                  </tr>
                </thead>

                <tbody>

                  {movimientosFiltrados.length === 0 ? (
                    <tr>
                      <td
                        colSpan={5}
                        className="sin-movimientos"
                      >
                        <strong>
                          {movimientos.length === 0
                            ? 'No hay ventas pagadas hoy'
                            : 'No se encontraron resultados'}
                        </strong>

                        <p>
                          {movimientos.length === 0
                            ? 'Las ventas pagadas aparecerán aquí.'
                            : 'Prueba con otro término o cambia los filtros.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    movimientosFiltrados.map(movimiento => (
                      <tr key={movimiento.id}>

                        <td>
                          {movimiento.hora}
                        </td>

                        <td>
                          <strong className="caja-pedido">
                            {movimiento.numeroPedido}
                          </strong>
                        </td>

                        <td>
                          {movimiento.concepto}
                        </td>

                        <td>
                          <span className="caja-metodo-pill">
                            {movimiento.metodo}
                          </span>
                        </td>

                        <td className="caja-importe verde">
                          {soles(movimiento.monto)}
                        </td>

                      </tr>
                    ))
                  )}

                </tbody>

              </table>
            </div>

            <footer className="caja-table-footer">
              <span aria-live="polite">
                Mostrando {movimientosFiltrados.length}
                {' '}de {movimientos.length} ventas
              </span>

              <strong>
                Total mostrado: {
                  soles(
                    sumarMontos(
                      movimientosFiltrados.map(
                        movimiento => movimiento.monto
                      )
                    )
                  )
                }
              </strong>
            </footer>

            <p className="caja-ayuda">
              El símbolo — indica que la hora de la venta
              no está disponible.
            </p>
          </>
        )}

      </section>

      {/* HISTORIAL DE CIERRES */}

      <section className="caja-card caja-historial">

        <div className="caja-card-heading caja-heading-row">
          <div>
            <h3>Historial de cierres de caja</h3>

            <p>
              Consulta los balances diarios registrados.
            </p>
          </div>

          <span className="caja-contador">
            {cierresCargados
              ? `${cierresHistoricos.length} registros`
              : 'Sin verificar'}
          </span>
        </div>

        {!cierresCargados ? (
          <div className="caja-empty">
            {cargando
              ? 'Cargando historial...'
              : 'Historial no disponible.'}
          </div>
        ) : (
          <div
            className="caja-table-scroll"
            role="region"
            aria-label="Historial de cierres"
            tabIndex={0}
          >
            <table className="movimientos-table">

              <thead>
                <tr>
                  <th scope="col">FECHA</th>
                  <th scope="col">INGRESOS</th>
                  <th scope="col">EGRESOS</th>
                  <th scope="col">SALDO NETO</th>
                  <th scope="col">ESTADO</th>
                </tr>
              </thead>

              <tbody>

                {cierresHistoricos.length === 0 ? (
                  <tr>
                    <td
                      colSpan={5}
                      className="sin-movimientos"
                    >
                      <strong>
                        No hay cierres registrados
                      </strong>

                      <p>
                        Los cierres diarios aparecerán aquí.
                      </p>
                    </td>
                  </tr>
                ) : (
                  cierresHistoricos.map(caja => (
                    <tr key={caja.idCaja}>

                      <td>
                        {formatoFecha(caja.fecha)}
                      </td>

                      <td className="caja-importe verde">
                        {soles(caja.totalIngresos)}
                      </td>

                      <td className="caja-importe rojo">
                        {soles(caja.totalEgresos)}
                      </td>

                      <td
                        className={`caja-importe ${
                          caja.saldoFinal == null
                            ? ''
                            : Number(caja.saldoFinal) < 0
                              ? 'rojo'
                              : 'verde'
                        }`}
                      >
                        {soles(caja.saldoFinal)}
                      </td>

                      <td>
                        <span
                          className={`caja-estado ${
                            estaCerrada(caja)
                              ? 'cerrado'
                              : 'pendiente'
                          }`}
                        >
                          {estaCerrada(caja)
                            ? 'Cerrado'
                            : 'Abierto'}
                        </span>
                      </td>

                    </tr>
                  ))
                )}

              </tbody>

            </table>
          </div>
        )}

      </section>

      {/* CONFIRMACIÓN DE CIERRE */}

      {confirmarCierre && (
        <dialog
          ref={modalRef}
          className="caja-modal"
          aria-labelledby="caja-modal-titulo"
          aria-describedby="caja-modal-descripcion"
          onCancel={evento => {
            evento.preventDefault();

            if (!cerrando) {
              setConfirmarCierre(false);
            }
          }}
        >

          <div className="caja-modal-icon" aria-hidden="true">
            S/
          </div>

          <h2 id="caja-modal-titulo">
            Confirmar cierre de caja
          </h2>

          <p id="caja-modal-descripcion">
            Verifica los importes correspondientes al
            {' '}{formatoFecha(hoy)} antes de continuar.
          </p>

          <div className="caja-modal-resumen">

            <div>
              <span>Ventas pagadas</span>
              <strong>{ventasHoy}</strong>
            </div>

            <div>
              <span>Ingresos</span>

              <strong className="verde">
                {soles(ingresosHoy)}
              </strong>
            </div>

            <div>
              <span>Egresos</span>

              <strong className="rojo">
                {soles(totalGastosHoy)}
              </strong>
            </div>

            <div className="caja-resumen-total">
              <span>Saldo neto</span>

              <strong>
                {soles(saldoFinal)}
              </strong>
            </div>

          </div>

          <div className="caja-modal-aviso">
            Se registrará el balance diario en el historial.
            Comprueba que todas las operaciones del día
            estén registradas.
          </div>

          <div className="caja-modal-actions">

            <button
              type="button"
              className="caja-btn caja-btn-secondary"
              onClick={() => setConfirmarCierre(false)}
              disabled={cerrando}
              autoFocus
            >
              Cancelar
            </button>

            <button
              type="button"
              className="caja-btn caja-btn-primary"
              onClick={cerrarCaja}
              disabled={!puedeCerrar || cerrando}
            >
              {cerrando
                ? 'Registrando...'
                : 'Confirmar cierre'}
            </button>

          </div>

        </dialog>
      )}

      {/* PIE DE PÁGINA */}

      <footer className="caja-footer">
        <span>FOCARELA · Gestión financiera</span>

        <span>
          Actualización cada 60 segundos · Horario de Perú
        </span>
      </footer>

    </main>
  );
}

export default Caja;