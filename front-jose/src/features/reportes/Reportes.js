import { useAvisoResultado } from '../../context/NotificacionesContext';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from 'react';

import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer
} from 'recharts';

import './Reportes.css';
import UiButton from '../../components/ui/Button';
import UiInput from '../../components/ui/Input';
import DataTable from '../../components/ui/DataTable';
import Loader from '../../components/ui/Loader';
import ErrorMessage from '../../components/ui/ErrorMessage';

import { listarVentas } from '../../services/api/venta/apiventa';
import { listarGastos } from '../../services/api/gasto/apigasto';

// FUNCIONES AUXILIARES

const fechaLima = (fecha = new Date()) =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(fecha);

const periodoActual = () => {
  const hoy = fechaLima();

  return {
    desde: `${hoy.slice(0, 7)}-01`,
    hasta: hoy
  };
};

const normalizar = valor =>
  String(valor ?? '').trim().toUpperCase();

const soles = valor =>
  valor == null
    ? '—'
    : `S/ ${Number(valor).toLocaleString('es-PE', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })}`;

function obtenerFecha(fecha) {
  if (!fecha) return '';

  const texto = String(fecha);

  if (/^\d{4}-\d{2}-\d{2}$/.test(texto)) {
    return texto;
  }

  // LocalDateTime enviado por Spring Boot.

  if (
    /^\d{4}-\d{2}-\d{2}T/.test(texto) &&
    !/(Z|[+-]\d{2}:?\d{2})$/.test(texto)
  ) {
    return texto.slice(0, 10);
  }

  const fechaValida = new Date(texto);

  return Number.isNaN(fechaValida.getTime())
    ? ''
    : fechaLima(fechaValida);
}

function formatoFecha(fecha) {
  if (!fecha) return 'Sin fecha';

  const [anio, mes, dia] = fecha.split('-');

  return `${dia}/${mes}/${anio}`;
}

function formatoPeriodo(periodo, agrupacion) {
  if (agrupacion === 'dia') {
    return formatoFecha(periodo);
  }

  const [anio, mes] = periodo.split('-');

  return `${mes}/${anio}`;
}

function validarLista(respuesta) {
  const datos = respuesta?.data ?? respuesta;

  if (
    normalizar(datos?.type) === 'ERROR' ||
    datos?.success === false
  ) {
    throw new Error(
      Array.isArray(datos.listMessage)
        ? datos.listMessage.join(' ')
        : datos.message || 'La consulta no fue aceptada.'
    );
  }

  if (!Array.isArray(datos)) {
    throw new Error(
      'El servidor devolvió información inválida.'
    );
  }

  return datos;
}

function convertirCentimos(valor) {
  if (
    valor == null ||
    valor === '' ||
    !Number.isFinite(Number(valor)) ||
    Number(valor) < 0
  ) {
    throw new Error(
      'Se encontraron importes monetarios inválidos.'
    );
  }

  const centimos = Math.round(Number(valor) * 100);

  if (!Number.isSafeInteger(centimos)) {
    throw new Error(
      'Un importe supera el límite permitido.'
    );
  }

  return centimos;
}

function mensajeError(error) {
  const estado = error?.response?.status;

  if (estado === 401) {
    return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
  }

  if (estado === 403) {
    return 'No tienes permisos para consultar los reportes.';
  }

  if (error?.request && !error?.response) {
    return 'No se pudo conectar con el servidor. Verifica tu conexión.';
  }

  return (
    error?.message ||
    'No se pudo generar el reporte.'
  );
}

function diasEntre(desde, hasta) {
  const inicio = new Date(`${desde}T00:00:00Z`);
  const fin = new Date(`${hasta}T00:00:00Z`);

  return Math.round(
    (fin.getTime() - inicio.getTime()) / 86400000
  ) + 1;
}

// CONSTRUIR PERIODOS DEL GRÁFICO

function construirPeriodos(desde, hasta, agrupacion) {
  const periodos = new Map();

  const fecha = new Date(`${desde}T00:00:00Z`);
  const limite = new Date(`${hasta}T00:00:00Z`);

  if (agrupacion === 'mes') {
    fecha.setUTCDate(1);
  }

  while (fecha <= limite) {
    const clave = fecha.toISOString().slice(
      0,
      agrupacion === 'dia' ? 10 : 7
    );

    periodos.set(clave, {
      periodo: clave,
      ingresosCentimos: 0,
      egresosCentimos: 0,
      ventas: 0,
      gastos: 0
    });

    if (agrupacion === 'dia') {
      fecha.setUTCDate(fecha.getUTCDate() + 1);
    } else {
      fecha.setUTCMonth(fecha.getUTCMonth() + 1);
    }
  }

  return periodos;
}

// COMPONENTE PRINCIPAL

function Reportes() {
  const [filtros, setFiltros] = useState(periodoActual);

  const [agrupacion, setAgrupacion] = useState('dia');

  const [reporte, setReporte] = useState(null);

  const [cargando, setCargando] = useState(true);

  const [error, setError] = useState('');
  const [errorFiltro, setErrorFiltro] = useState('');
  const [aviso, setAviso] = useAvisoResultado();

  const bloqueoConsulta = useRef(false);

  const { desde, hasta } = filtros;

  // CONSULTAR REPORTE

  const consultarReporte = useCallback(async (periodo) => {
    if (bloqueoConsulta.current) return;

    setErrorFiltro('');
    setAviso('');

    const { desde, hasta } = periodo;

    if (!desde || !hasta) {
      setErrorFiltro(
        'Selecciona la fecha inicial y la fecha final.'
      );

      setCargando(false);
      return;
    }

    if (desde > hasta) {
      setErrorFiltro(
        'La fecha inicial no puede ser posterior a la fecha final.'
      );

      setCargando(false);
      return;
    }

    if (hasta > fechaLima()) {
      setErrorFiltro(
        'La fecha final no puede ser posterior a hoy.'
      );

      setCargando(false);
      return;
    }

    const cantidadDias = diasEntre(desde, hasta);

    if (
      !Number.isFinite(cantidadDias) ||
      cantidadDias < 1 ||
      cantidadDias > 366
    ) {
      setErrorFiltro(
        'Selecciona un periodo de hasta 366 días.'
      );

      setCargando(false);
      return;
    }

    bloqueoConsulta.current = true;

    setCargando(true);
    setError('');

    try {
      const [respuestaVentas, respuestaGastos] =
        await Promise.all([
          listarVentas(),
          listarGastos()
        ]);

      const ventas = validarLista(respuestaVentas);
      const gastos = validarLista(respuestaGastos);

      const ventasPeriodo = ventas
        .filter(venta =>
          normalizar(venta.estadoPago) === 'PAGADO'
        )
        .map(venta => {
          const fecha = obtenerFecha(venta.fechaVenta);

          if (!fecha) {
            throw new Error(
              'Existe una venta pagada sin fecha válida.'
            );
          }

          return {
            fecha,
            total: venta.total
          };
        })
        .filter(venta =>
          venta.fecha >= desde &&
          venta.fecha <= hasta
        )
        .map(venta => ({
          fecha: venta.fecha,
          centimos: convertirCentimos(venta.total)
        }));

      const gastosPeriodo = gastos
        .map(gasto => {
          const fecha = obtenerFecha(gasto.fecha);

          if (!fecha) {
            throw new Error(
              'Existe un gasto sin fecha válida.'
            );
          }

          return {
            fecha,
            monto: gasto.monto
          };
        })
        .filter(gasto =>
          gasto.fecha >= desde &&
          gasto.fecha <= hasta
        )
        .map(gasto => ({
          fecha: gasto.fecha,
          centimos: convertirCentimos(gasto.monto)
        }));

      setReporte({
        desde,
        hasta,
        ventas: ventasPeriodo,
        gastos: gastosPeriodo,
        actualizado: new Date()
      });

      // Evita gráficos diarios demasiado extensos.

      setAgrupacion(
        cantidadDias <= 31 ? 'dia' : 'mes'
      );

    } catch (error) {
      setError(mensajeError(error));

    } finally {
      bloqueoConsulta.current = false;
      setCargando(false);
    }
  }, [setAviso]);

  useEffect(() => {
    consultarReporte(periodoActual());
  }, [consultarReporte]);

  // FILTROS

  const cambiarFiltro = (campo, valor) => {
    setFiltros(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    setErrorFiltro('');
    setAviso('');
  };

  const actualizar = evento => {
    evento.preventDefault();

    consultarReporte({
      desde,
      hasta
    });
  };

  const restablecerPeriodo = () => {
    const periodo = periodoActual();

    setFiltros(periodo);
    setErrorFiltro('');
    setAviso('');

    consultarReporte(periodo);
  };

  const filtrosModificados = Boolean(
    reporte &&
    (
      reporte.desde !== desde ||
      reporte.hasta !== hasta
    )
  );

  // INDICADORES FINANCIEROS

  const ingresos = reporte
    ? reporte.ventas.reduce(
        (total, venta) => total + venta.centimos,
        0
      ) / 100
    : null;

  const egresos = reporte
    ? reporte.gastos.reduce(
        (total, gasto) => total + gasto.centimos,
        0
      ) / 100
    : null;

  const resultadoNeto = reporte
    ? Math.round((ingresos - egresos) * 100) / 100
    : null;

  const cantidadVentas = reporte?.ventas.length ?? 0;

  const cantidadGastos = reporte?.gastos.length ?? 0;

  const ticketPromedio = reporte
    ? cantidadVentas > 0
      ? ingresos / cantidadVentas
      : 0
    : null;

  const hayMovimientos =
    cantidadVentas > 0 || cantidadGastos > 0;

  // AGRUPAR INGRESOS Y EGRESOS

  const grupos = useMemo(() => {
    if (!reporte) return [];

    const periodos = construirPeriodos(
      reporte.desde,
      reporte.hasta,
      agrupacion
    );

    const obtenerClave = fecha =>
      agrupacion === 'dia'
        ? fecha
        : fecha.slice(0, 7);

    reporte.ventas.forEach(venta => {
      const grupo = periodos.get(
        obtenerClave(venta.fecha)
      );

      if (grupo) {
        grupo.ingresosCentimos += venta.centimos;
        grupo.ventas += 1;
      }
    });

    reporte.gastos.forEach(gasto => {
      const grupo = periodos.get(
        obtenerClave(gasto.fecha)
      );

      if (grupo) {
        grupo.egresosCentimos += gasto.centimos;
        grupo.gastos += 1;
      }
    });

    return Array.from(periodos.values()).map(grupo => ({
      periodo: grupo.periodo,

      etiqueta: formatoPeriodo(
        grupo.periodo,
        agrupacion
      ),

      ingresos: grupo.ingresosCentimos / 100,

      egresos: grupo.egresosCentimos / 100,

      resultado:
        (
          grupo.ingresosCentimos -
          grupo.egresosCentimos
        ) / 100,

      ventas: grupo.ventas,

      gastos: grupo.gastos
    }));
  }, [reporte, agrupacion]);

  const permiteAgrupacionDiaria =
    reporte &&
    diasEntre(reporte.desde, reporte.hasta) <= 31;

  const puedeExportar =
    Boolean(reporte) &&
    !cargando &&
    !error &&
    !errorFiltro &&
    !filtrosModificados;

  // EXPORTAR REPORTE CSV

  function exportarCSV() {
    if (!puedeExportar) return;

    try {
      const filas = [
        [
          'Periodo',
          'Ingresos (PEN)',
          'Egresos (PEN)',
          'Resultado neto (PEN)',
          'Ventas pagadas',
          'Gastos registrados'
        ],

        ...grupos.map(grupo => [
          grupo.etiqueta,
          grupo.ingresos.toFixed(2),
          grupo.egresos.toFixed(2),
          grupo.resultado.toFixed(2),
          grupo.ventas,
          grupo.gastos
        ]),

        [
          'TOTAL',
          ingresos.toFixed(2),
          egresos.toFixed(2),
          resultadoNeto.toFixed(2),
          cantidadVentas,
          cantidadGastos
        ]
      ];

      const csv = filas
        .map(fila =>
          fila
            .map(valor =>
              `"${String(valor).replace(/"/g, '""')}"`
            )
            .join(',')
        )
        .join('\r\n');

      const archivo = new Blob(
        ['\uFEFF', csv],
        {
          type: 'text/csv;charset=utf-8'
        }
      );

      const url = URL.createObjectURL(archivo);

      const enlace = document.createElement('a');

      enlace.href = url;

      enlace.download =
        `reporte_${reporte.desde}_${reporte.hasta}_${agrupacion}.csv`;

      try {
        document.body.appendChild(enlace);
        enlace.click();
      } finally {
        enlace.remove();

        window.setTimeout(() => {
          URL.revokeObjectURL(url);
        }, 1000);
      }

      setAviso(
        'Se inició la descarga del reporte CSV.'
      );

    } catch (error) {
      setAviso('');
      setError(
        'No se pudo exportar el reporte. Intenta nuevamente.'
      );
    }
  }

  // TARJETAS DE INDICADORES

  const indicadores = [
    {
      titulo: 'Ingresos pagados',
      valor: soles(ingresos),
      descripcion: reporte
        ? `${cantidadVentas} ventas pagadas`
        : 'Ventas del periodo',
      clase: 'verde'
    },
    {
      titulo: 'Egresos registrados',
      valor: soles(egresos),
      descripcion: reporte
        ? `${cantidadGastos} gastos registrados`
        : 'Gastos del periodo',
      clase: 'rojo'
    },
    {
      titulo: 'Resultado neto',
      valor: soles(resultadoNeto),
      descripcion: 'Ingresos menos egresos',
      clase:
        resultadoNeto == null
          ? ''
          : resultadoNeto < 0
            ? 'rojo'
            : 'verde'
    },
    {
      titulo: 'Ticket promedio',
      valor: soles(ticketPromedio),
      descripcion: 'Importe promedio por venta',
      clase: ''
    }
  ];

  return (
    <main className="reportes-page">

      {/* ENCABEZADO */}

      <header className="reportes-header">
        <div>
          <p className="reportes-eyebrow">
            GESTIÓN FINANCIERA
          </p>

          <h1>Reportes</h1>

          <p>
            Consulta y compara los ingresos y egresos
            registrados en FOCARELA.
          </p>
        </div>

        <UiButton
          type="button"
          className="exportar-btn"
          onClick={exportarCSV}
          disabled={!puedeExportar}
        >
          <span aria-hidden="true">↓</span>
          Exportar CSV
        </UiButton>
      </header>

      {/* FILTROS */}

      <form
        className="reportes-card"
        onSubmit={actualizar}
      >
        <div className="reportes-card-heading">
          <h2>Periodo de consulta</h2>

          <p>
            Selecciona las fechas para generar
            el reporte financiero.
          </p>
        </div>

        <div className="filtros-row">

          <div className="filtro-field">
            <label htmlFor="reporte-desde">
              Fecha inicial
            </label>

            <UiInput
              id="reporte-desde"
              type="date"
              value={desde}
              max={hasta || fechaLima()}
              onChange={evento =>
                cambiarFiltro(
                  'desde',
                  evento.target.value
                )
              }
              disabled={cargando}
              required
            />
          </div>

          <div className="filtro-field">
            <label htmlFor="reporte-hasta">
              Fecha final
            </label>

            <UiInput
              id="reporte-hasta"
              type="date"
              value={hasta}
              min={desde || undefined}
              max={fechaLima()}
              onChange={evento =>
                cambiarFiltro(
                  'hasta',
                  evento.target.value
                )
              }
              disabled={cargando}
              required
            />
          </div>

          <UiButton
            type="button"
            className="reportes-secondary-btn"
            onClick={restablecerPeriodo}
            disabled={cargando}
          >
            Mes actual
          </UiButton>

          <UiButton
            type="submit"
            className="actualizar-btn"
            disabled={cargando}
          >
            {cargando
              ? 'Consultando...'
              : 'Generar reporte'}
          </UiButton>

        </div>

        <small className="reportes-help">
          Las fechas se consideran según el horario
          de Perú. Puedes consultar hasta 366 días.
        </small>

        {errorFiltro && (
          <ErrorMessage
            className="reportes-alert error"
            role="alert"
          >
            {errorFiltro}
          </ErrorMessage>
        )}
      </form>

      {/* ESTADOS Y MENSAJES */}

      {error && (
        <ErrorMessage
          className="reportes-alert error"
          role="alert"
        >
          <div>
            <strong>No se pudo completar la operación</strong>

            <p>{error}</p>

            {reporte && (
              <p>
                Se conserva el último reporte consultado.
                Actualiza los datos antes de exportarlo.
              </p>
            )}
          </div>

          <UiButton
            type="button"
            className="reportes-secondary-btn"
            onClick={() =>
              consultarReporte({ desde, hasta })
            }
            disabled={cargando}
          >
            Reintentar
          </UiButton>
        </ErrorMessage>
      )}

      {aviso && (
        <div
          className="reportes-alert success"
          role="status"
        >
          <span>{aviso}</span>

          <UiButton
            type="button"
            className="reportes-close-btn"
            aria-label="Cerrar aviso"
            onClick={() => setAviso('')}
          >
            ×
          </UiButton>
        </div>
      )}

      {filtrosModificados && !cargando && (
        <div
          className="reportes-alert warning"
          role="status"
        >
          Las fechas fueron modificadas. Presiona
          «Generar reporte» para aplicar los cambios.
        </div>
      )}

      <div
        className="reportes-update"
        role="status"
      >
        <span
          className={`reportes-dot ${
            cargando
              ? 'loading'
              : error || !reporte
                ? 'warning'
                : 'online'
          }`}
          aria-hidden="true"
        />

        {cargando
          ? 'Consultando información financiera...'
          : error
            ? 'No se pudo actualizar la información'
            : reporte
              ? `Última consulta: ${
                  reporte.actualizado.toLocaleString(
                    'es-PE',
                    {
                      timeZone: 'America/Lima'
                    }
                  )
                }`
              : 'Reporte no disponible'}
      </div>

      {/* PERIODO GENERADO */}

      {reporte && (
        <div className="reportes-periodo">
          <span>Periodo del reporte mostrado</span>

          <strong>
            {formatoFecha(reporte.desde)}
            {' — '}
            {formatoFecha(reporte.hasta)}
          </strong>
        </div>
      )}

      {/* INDICADORES */}

      <section
        className="reportes-stats"
        aria-label="Indicadores financieros"
        aria-busy={cargando}
      >
        {indicadores.map(indicador => (
          <article
            className="reportes-stat-card"
            key={indicador.titulo}
          >
            <p className="reportes-stat-label">
              {indicador.titulo}
            </p>

            <strong
              className={`reportes-stat-value ${indicador.clase}`}
            >
              {indicador.valor}
            </strong>

            <span className="reportes-stat-sub">
              {indicador.descripcion}
            </span>
          </article>
        ))}
      </section>

      {/* GRÁFICO FINANCIERO */}

      <section className="reportes-card">

        <div className="grafico-top">
          <div className="reportes-card-heading">
            <h2>Ingresos y egresos</h2>

            <p>
              Comparación de los importes
              del periodo consultado.
            </p>
          </div>

          {reporte && (
            <div className="reportes-group-field">
              <label htmlFor="reporte-agrupacion">
                Agrupar por
              </label>

              <select
                id="reporte-agrupacion"
                value={agrupacion}
                onChange={evento =>
                  setAgrupacion(evento.target.value)
                }
                disabled={cargando}
              >
                <option
                  value="dia"
                  disabled={!permiteAgrupacionDiaria}
                >
                  Día
                </option>

                <option value="mes">
                  Mes
                </option>
              </select>
            </div>
          )}
        </div>

        {cargando && !reporte ? (
          <Loader className="reportes-empty" role="status">
            <span
              className="reportes-spinner"
              aria-hidden="true"
            />

            <strong>Generando reporte...</strong>

            <p>
              Consultando las ventas pagadas
              y los gastos registrados.
            </p>
          </Loader>

        ) : !reporte ? (
          <div className="reportes-empty">
            <strong>Reporte no disponible</strong>

            <p>
              Verifica tu conexión y vuelve a
              generar el reporte.
            </p>
          </div>

        ) : !hayMovimientos ? (
          <div className="reportes-empty">
            <span
              className="reportes-empty-icon"
              aria-hidden="true"
            >
              ▥
            </span>

            <strong>Sin movimientos en este periodo</strong>

            <p>
              No existen ventas pagadas ni gastos
              registrados entre las fechas consultadas.
            </p>

            <UiButton
              type="button"
              className="reportes-secondary-btn"
              onClick={restablecerPeriodo}
              disabled={cargando}
            >
              Consultar mes actual
            </UiButton>
          </div>

        ) : (
          <>

            <div
              className="reportes-chart"
              role="img"
              aria-label={
                `Gráfico de ingresos y egresos. ` +
                `Ingresos: ${soles(ingresos)}. ` +
                `Egresos: ${soles(egresos)}. ` +
                `Resultado neto: ${soles(resultadoNeto)}.`
              }
            >
              <ResponsiveContainer
                width="100%"
                height={320}
              >
                <BarChart
                  data={grupos}
                  margin={{
                    top: 15,
                    right: 15,
                    bottom: 10,
                    left: 5
                  }}
                >
                  <CartesianGrid
                    stroke="#e9e5e1"
                    strokeDasharray="4 4"
                    vertical={false}
                  />

                  <XAxis
                    dataKey="etiqueta"
                    axisLine={false}
                    tickLine={false}
                    minTickGap={20}
                    tick={{
                      fontSize: 11,
                      fill: '#57534e'
                    }}
                  />

                  <YAxis
                    width={80}
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fontSize: 11,
                      fill: '#57534e'
                    }}
                    tickFormatter={valor =>
                      `S/ ${valor.toLocaleString('es-PE')}`
                    }
                  />

                  <Tooltip
                    formatter={(valor, nombre) => [
                      soles(valor),
                      nombre
                    ]}
                    labelFormatter={etiqueta =>
                      `Periodo: ${etiqueta}`
                    }
                    cursor={{
                      fill: '#faf5ef'
                    }}
                    contentStyle={{
                      borderRadius: 9,
                      border: '1px solid #e7e5e4'
                    }}
                  />

                  <Legend />

                  <Bar
                    dataKey="ingresos"
                    name="Ingresos"
                    fill="#16875b"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={38}
                    isAnimationActive={false}
                  />

                  <Bar
                    dataKey="egresos"
                    name="Egresos"
                    fill="#c2410c"
                    radius={[5, 5, 0, 0]}
                    maxBarSize={38}
                    isAnimationActive={false}
                  />

                </BarChart>
              </ResponsiveContainer>
            </div>

            <p className="reportes-help">
              Los periodos sin movimientos se muestran
              con importe cero. Consulta la tabla inferior
              para conocer los valores exactos.
            </p>

          </>
        )}

        {reporte && !permiteAgrupacionDiaria && (
          <p className="reportes-help">
            La agrupación diaria está disponible para
            periodos de hasta 31 días.
          </p>
        )}

      </section>

      {/* DETALLE DEL REPORTE */}

      {reporte && (
        <section className="reportes-card">

          <div className="reportes-card-heading">
            <h2>Detalle financiero</h2>

            <p>
              Importes agrupados por
              {' '}{agrupacion === 'dia' ? 'día' : 'mes'}.
            </p>
          </div>

          <div
            className="reportes-table-wrap"
            role="region"
            aria-label="Detalle financiero del reporte"
            tabIndex={0}
          >
            <DataTable className="reportes-table">

              <thead>
                <tr>
                  <th scope="col">PERIODO</th>
                  <th scope="col">VENTAS</th>
                  <th scope="col">GASTOS</th>
                  <th scope="col">INGRESOS</th>
                  <th scope="col">EGRESOS</th>
                  <th scope="col">RESULTADO NETO</th>
                </tr>
              </thead>

              <tbody>
                {grupos.map(grupo => (
                  <tr key={grupo.periodo}>

                    <td className="reporte-fecha">
                      {grupo.etiqueta}
                    </td>

                    <td>{grupo.ventas}</td>

                    <td>{grupo.gastos}</td>

                    <td className="verde">
                      {soles(grupo.ingresos)}
                    </td>

                    <td className="rojo">
                      {soles(grupo.egresos)}
                    </td>

                    <td
                      className={
                        grupo.resultado < 0
                          ? 'rojo'
                          : grupo.resultado > 0
                            ? 'verde'
                            : ''
                      }
                    >
                      {soles(grupo.resultado)}
                    </td>

                  </tr>
                ))}
              </tbody>

              <tfoot>
                <tr>
                  <th scope="row">TOTAL</th>

                  <td>{cantidadVentas}</td>

                  <td>{cantidadGastos}</td>

                  <td className="verde">
                    {soles(ingresos)}
                  </td>

                  <td className="rojo">
                    {soles(egresos)}
                  </td>

                  <td
                    className={
                      resultadoNeto < 0
                        ? 'rojo'
                        : 'verde'
                    }
                  >
                    {soles(resultadoNeto)}
                  </td>
                </tr>
              </tfoot>

            </DataTable>
          </div>

          <footer className="reportes-table-footer">
            <span>
              {grupos.length}
              {' '}
              {agrupacion === 'dia'
                ? 'días consultados'
                : 'meses consultados'}
            </span>

            <UiButton
              type="button"
              className="exportar-btn"
              onClick={exportarCSV}
              disabled={!puedeExportar}
            >
              Descargar reporte CSV
            </UiButton>
          </footer>

        </section>
      )}

      {/* AYUDA */}

      <details className="reportes-documentacion">

        <summary>
          ¿Cómo se calculan estos indicadores?
        </summary>

        <div>
          <p>
            <strong>Ingresos:</strong> suma de las
            ventas con estado de pago PAGADO.
          </p>

          <p>
            <strong>Egresos:</strong> suma de los
            gastos registrados durante el periodo.
          </p>

          <p>
            <strong>Resultado neto:</strong> diferencia
            entre ingresos pagados y egresos registrados.
            No representa necesariamente la utilidad
            contable del negocio.
          </p>

          <p>
            <strong>Ticket promedio:</strong> ingresos
            divididos entre la cantidad de ventas pagadas.
          </p>

          <p>
            <strong>Exportación CSV:</strong> descarga
            los resultados del periodo generado para
            consultarlos en una hoja de cálculo.
          </p>
        </div>

      </details>

      <footer className="reportes-footer">
        <span>FOCARELA · Reportes financieros</span>

        <span>
          Moneda: soles peruanos (PEN)
        </span>
      </footer>

    </main>
  );
}

export default Reportes;
