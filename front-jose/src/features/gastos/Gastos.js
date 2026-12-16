import { useAvisoResultado } from '../../context/NotificacionesContext';
import React, {
  useEffect,
  useState,
  useCallback,
  useRef
} from 'react';

import './Gastos.css';

import {
  listarGastos,
  crearGasto,
  actualizarGasto,
  eliminarGasto
} from '../../services/api/gasto/apigasto';

import {
  listarCategoriasGasto,
  crearCategoriaGasto
} from '../../services/api/categoriagasto/apicategoriagasto';
import ModalShell from '../../components/ui/Modal';

// FUNCIONES AUXILIARES

const fechaActual = () =>
  new Intl.DateTimeFormat('sv-SE', {
    timeZone: 'America/Lima',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit'
  }).format(new Date());

const normalizar = valor =>
  String(valor ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const soles = valor =>
  `S/ ${Number(valor).toLocaleString('es-PE', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  })}`;

const formatoFecha = fecha => {
  if (!fecha) return 'Sin fecha';

  const [anio, mes, dia] =
    String(fecha).slice(0, 10).split('-');

  return `${dia}/${mes}/${anio}`;
};

const obtenerId = gasto =>
  gasto.idGasto ?? gasto.id;

const obtenerIdCategoria = gasto =>
  gasto.idCategoriaGasto ??
  gasto.categoriaGasto?.idCategoriaGasto ??
  '';

const sumarGastos = gastos =>
  gastos.reduce(
    (total, gasto) =>
      total + Math.round(Number(gasto.monto || 0) * 100),
    0
  ) / 100;

function validarRespuesta(respuesta) {
  const datos = respuesta?.data ?? respuesta;

  if (
    normalizar(datos?.type) === 'error' ||
    datos?.success === false
  ) {
    const mensaje = Array.isArray(datos.listMessage)
      ? datos.listMessage.join(' ')
      : datos.message;

    throw new Error(
      mensaje || 'No se pudo completar la operación.'
    );
  }

  return datos;
}

function validarLista(respuesta) {
  const datos = validarRespuesta(respuesta);

  if (!Array.isArray(datos)) {
    throw new Error(
      'El servidor devolvió información inválida.'
    );
  }

  return datos;
}

function mensajeError(error) {
  if (error?.response?.status === 401) {
    return 'Tu sesión ha expirado. Vuelve a iniciar sesión.';
  }

  if (error?.response?.status === 403) {
    return 'No tienes permisos para realizar esta operación.';
  }

  if (error?.response?.status === 409) {
    return 'El registro ya existe o está relacionado con otros datos.';
  }

  if (error?.request && !error?.response) {
    return 'No se pudo conectar con el servidor. Verifica tu conexión.';
  }

  const datos = error?.response?.data;

  if (Array.isArray(datos?.listMessage)) {
    return datos.listMessage.join(' ');
  }

  return (
    datos?.message ||
    error?.message ||
    'Ocurrió un error. Intenta nuevamente.'
  );
}

// MODAL REUTILIZABLE

function Modal({ titulo, cerrar, ocupado, children }) {
  const modalRef = useRef(null);

  useEffect(() => {
    const anterior = document.activeElement;
    const overflowAnterior = document.body.style.overflow;

    document.body.style.overflow = 'hidden';

    const primerCampo = modalRef.current?.querySelector(
      'input, button'
    );

    primerCampo?.focus();

    return () => {
      document.body.style.overflow = overflowAnterior;

      if (anterior?.isConnected) {
        anterior.focus();
      }
    };
  }, []);

  const manejarTeclado = evento => {
    if (evento.key === 'Escape' && !ocupado) {
      cerrar();
    }

    if (evento.key !== 'Tab') return;

    const elementos = modalRef.current?.querySelectorAll(
      'button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled)'
    );

    if (!elementos?.length) {
      evento.preventDefault();
      return;
    }

    const primero = elementos[0];
    const ultimo = elementos[elementos.length - 1];

    if (
      evento.shiftKey &&
      document.activeElement === primero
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
  };

  return (
    <div
      className="gastos-modal-overlay"
      onMouseDown={evento => {
        if (
          evento.target === evento.currentTarget &&
          !ocupado
        ) {
          cerrar();
        }
      }}
    >
      <ModalShell
        as="section"
        className="gastos-modal-card"
        role="dialog"
        aria-modal="true"
        aria-labelledby="gastos-modal-titulo"
        ref={modalRef}
        onKeyDown={manejarTeclado}
        tabIndex={-1}
      >
        <header className="gastos-modal-header">
          <h2 id="gastos-modal-titulo">{titulo}</h2>

          <button
            type="button"
            className="gastos-modal-close"
            onClick={cerrar}
            disabled={ocupado}
            aria-label="Cerrar ventana"
          >
            ×
          </button>
        </header>

        {children}
      </ModalShell>
    </div>
  );
}

// COMPONENTE PRINCIPAL

function Gastos() {
  const [gastos, setGastos] = useState([]);
  const [categorias, setCategorias] = useState([]);

  const [fecha, setFecha] = useState(fechaActual);
  const [categoriaSeleccionada, setCategoriaSeleccionada] =
    useState('');

  const [monto, setMonto] = useState('');
  const [descripcion, setDescripcion] = useState('');
  const [editandoId, setEditandoId] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [datosCargados, setDatosCargados] = useState(false);

  const [errorCarga, setErrorCarga] = useState('');
  const [mensaje, setMensaje] = useAvisoResultado();
  const [errorFormulario, setErrorFormulario] = useState('');

  // Categorías

  const [categoriaModal, setCategoriaModal] = useState(false);
  const [nombreCategoria, setNombreCategoria] = useState('');
  const [descripcionCategoria, setDescripcionCategoria] =
    useState('');

  const [errorCategoria, setErrorCategoria] = useState('');
  const [guardandoCategoria, setGuardandoCategoria] =
    useState(false);

  // Eliminación

  const [gastoEliminar, setGastoEliminar] = useState(null);
  const [eliminando, setEliminando] = useState(false);
  const [errorEliminar, setErrorEliminar] = useState('');

  // Filtros

  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] = useState('');

  const [filtroMes, setFiltroMes] = useState(
    () => fechaActual().slice(0, 7)
  );

  const [pagina, setPagina] = useState(1);

  const bloqueoRef = useRef(false);
  const formularioRef = useRef(null);
  const montoRef = useRef(null);

  const POR_PAGINA = 8;

  const ocupado =
    guardando || guardandoCategoria || eliminando;

  // CARGAR DATOS

  const cargarDatos = useCallback(async () => {
    setCargando(true);
    setErrorCarga('');

    try {
      const [respuestaCategorias, respuestaGastos] =
        await Promise.all([
          listarCategoriasGasto(),
          listarGastos()
        ]);

      const listaCategorias =
        validarLista(respuestaCategorias);

      const listaGastos =
        validarLista(respuestaGastos);

      setCategorias(
        [...listaCategorias].sort((a, b) =>
          String(a.nombre).localeCompare(
            String(b.nombre),
            'es'
          )
        )
      );

      setGastos(
        [...listaGastos].sort((a, b) =>
          String(b.fecha || '').localeCompare(
            String(a.fecha || '')
          )
        )
      );

      setDatosCargados(true);

      return true;

    } catch (error) {
      setErrorCarga(mensajeError(error));
      return false;

    } finally {
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargarDatos();
  }, [cargarDatos]);

  // OBTENER NOMBRE DE CATEGORÍA

  const nombreTipo = gasto => {
    const categoria = categorias.find(
      item =>
        String(item.idCategoriaGasto) ===
        String(obtenerIdCategoria(gasto))
    );

    return (
      categoria?.nombre ||
      gasto.categoriaGasto?.nombre ||
      gasto.nombreCategoria ||
      'Sin categoría'
    );
  };

  // RESUMEN DEL MES ACTUAL

  const mesActual = fechaActual().slice(0, 7);

  const gastosDelMes = gastos.filter(
    gasto =>
      String(gasto.fecha || '').slice(0, 7) === mesActual
  );

  const totalMes = sumarGastos(gastosDelMes);

  const totalesPorTipo = gastosDelMes.reduce(
    (acumulador, gasto) => {
      const nombre = nombreTipo(gasto);

      acumulador.set(
        nombre,
        (acumulador.get(nombre) || 0) +
          Math.round(Number(gasto.monto || 0) * 100)
      );

      return acumulador;
    },
    new Map()
  );

  const desglose = Array.from(totalesPorTipo.entries())
    .sort((a, b) => b[1] - a[1]);

  const nombreMes = new Date(
    `${mesActual}-15T12:00:00`
  ).toLocaleDateString('es-PE', {
    month: 'long',
    year: 'numeric'
  });

  // LIMPIAR FORMULARIO

  const limpiarFormulario = () => {
    setFecha(fechaActual());
    setCategoriaSeleccionada('');
    setMonto('');
    setDescripcion('');
    setEditandoId(null);
    setErrorFormulario('');
  };

  // GUARDAR O ACTUALIZAR GASTO

  const guardarGasto = async evento => {
    evento.preventDefault();

    if (bloqueoRef.current) return;

    setErrorFormulario('');
    setMensaje(null);

    const montoNum = Number(monto);

    if (!fecha) {
      setErrorFormulario('Selecciona la fecha del gasto.');
      return;
    }

    if (fecha > fechaActual()) {
      setErrorFormulario(
        'La fecha del gasto no puede ser posterior a hoy.'
      );
      return;
    }

    const categoriaValida = categorias.some(
      categoria =>
        String(categoria.idCategoriaGasto) ===
        String(categoriaSeleccionada)
    );

    if (!categoriaValida) {
      setErrorFormulario(
        'Selecciona una categoría de gasto válida.'
      );
      return;
    }

    if (
      !Number.isFinite(montoNum) ||
      montoNum <= 0
    ) {
      setErrorFormulario(
        'Ingresa un monto mayor a S/ 0.00.'
      );

      montoRef.current?.focus();
      return;
    }

    if (!/^\d+(\.\d{1,2})?$/.test(monto)) {
      setErrorFormulario(
        'Ingresa un monto con un máximo de dos decimales.'
      );

      montoRef.current?.focus();
      return;
    }

    const payload = {
      idCategoriaGasto: categoriaSeleccionada,
      monto: Math.round(montoNum * 100) / 100,
      fecha,
      descripcion: descripcion.trim() || '-'
    };

    bloqueoRef.current = true;
    setGuardando(true);

    try {
      const esEdicion = editandoId !== null;

      const respuesta = esEdicion
        ? await actualizarGasto(editandoId, payload)
        : await crearGasto(payload);

      validarRespuesta(respuesta);

      const fechaGuardada = fecha;

      limpiarFormulario();

      // Mostrar el periodo del gasto registrado.
      setFiltroMes(fechaGuardada.slice(0, 7));
      setFiltroCategoria('');
      setBusqueda('');
      setPagina(1);

      setMensaje({
        tipo: 'exito',
        texto: esEdicion
          ? 'Gasto actualizado correctamente.'
          : 'Gasto registrado correctamente.'
      });

      await cargarDatos();

    } catch (error) {
      setErrorFormulario(mensajeError(error));

    } finally {
      bloqueoRef.current = false;
      setGuardando(false);
    }
  };

  // EDITAR GASTO

  const editarGasto = gasto => {
    if (ocupado) return;

    const id = obtenerId(gasto);

    if (id == null) {
      setMensaje({
        tipo: 'error',
        texto: 'No se pudo identificar el gasto seleccionado.'
      });
      return;
    }

    setEditandoId(id);

    setFecha(
      gasto.fecha
        ? String(gasto.fecha).slice(0, 10)
        : ''
    );

    setCategoriaSeleccionada(
      String(obtenerIdCategoria(gasto))
    );

    setMonto(String(gasto.monto ?? ''));

    setDescripcion(
      gasto.descripcion === '-'
        ? ''
        : gasto.descripcion || ''
    );

    setErrorFormulario('');
    setMensaje(null);

    formularioRef.current?.scrollIntoView({
      block: 'start'
    });

    montoRef.current?.focus({
      preventScroll: true
    });
  };

  const cancelarEdicion = () => {
    limpiarFormulario();

    setMensaje({
      tipo: 'info',
      texto: 'Edición cancelada. No se realizaron cambios.'
    });
  };

  // CREAR CATEGORÍA

  const abrirCategoria = () => {
    setNombreCategoria('');
    setDescripcionCategoria('');
    setErrorCategoria('');
    setCategoriaModal(true);
  };

  const cerrarCategoria = () => {
    if (guardandoCategoria) return;

    setCategoriaModal(false);
    setNombreCategoria('');
    setDescripcionCategoria('');
    setErrorCategoria('');
  };

  const agregarTipo = async evento => {
    evento.preventDefault();

    if (bloqueoRef.current) return;

    setErrorCategoria('');

    const nombre = nombreCategoria.trim();

    if (!nombre) {
      setErrorCategoria(
        'Ingresa el nombre de la categoría.'
      );
      return;
    }

    const existe = categorias.some(
      categoria =>
        normalizar(categoria.nombre) === normalizar(nombre)
    );

    if (existe) {
      setErrorCategoria(
        'Ya existe una categoría con ese nombre.'
      );
      return;
    }

    bloqueoRef.current = true;
    setGuardandoCategoria(true);

    try {
      const respuesta = await crearCategoriaGasto({
        nombre,
        descripcion:
          descripcionCategoria.trim() || `Categoría ${nombre}`
      });

      const nueva = validarRespuesta(respuesta);

      setCategoriaModal(false);
      setNombreCategoria('');
      setDescripcionCategoria('');

      setMensaje({
        tipo: 'exito',
        texto: `Categoría "${nombre}" creada correctamente.`
      });

      try {
        const lista = validarLista(
          await listarCategoriasGasto()
        );

        setCategorias(
          [...lista].sort((a, b) =>
            String(a.nombre).localeCompare(
              String(b.nombre),
              'es'
            )
          )
        );

        const categoriaCreada = lista.find(
          categoria =>
            normalizar(categoria.nombre) === normalizar(nombre)
        );

        const id =
          nueva?.idCategoriaGasto ??
          categoriaCreada?.idCategoriaGasto;

        if (id != null) {
          setCategoriaSeleccionada(String(id));
        }

      } catch (error) {
        setMensaje({
          tipo: 'info',
          texto:
            'La categoría fue creada. Actualiza los datos para visualizarla.'
        });
      }

    } catch (error) {
      setErrorCategoria(mensajeError(error));

    } finally {
      bloqueoRef.current = false;
      setGuardandoCategoria(false);
    }
  };

  // ELIMINAR GASTO

  const confirmarEliminar = gasto => {
    setErrorEliminar('');
    setGastoEliminar(gasto);
  };

  const cerrarEliminar = () => {
    if (eliminando) return;

    setGastoEliminar(null);
    setErrorEliminar('');
  };

  const handleEliminarGasto = async () => {
    if (!gastoEliminar || bloqueoRef.current) return;

    const id = obtenerId(gastoEliminar);

    if (id == null) {
      setErrorEliminar(
        'No se pudo identificar el gasto.'
      );
      return;
    }

    bloqueoRef.current = true;
    setEliminando(true);
    setErrorEliminar('');

    try {
      validarRespuesta(
        await eliminarGasto(id)
      );

      setGastos(anterior =>
        anterior.filter(
          gasto =>
            String(obtenerId(gasto)) !== String(id)
        )
      );

      if (String(editandoId) === String(id)) {
        limpiarFormulario();
      }

      setGastoEliminar(null);

      setMensaje({
        tipo: 'exito',
        texto: 'Gasto eliminado correctamente.'
      });

      await cargarDatos();

    } catch (error) {
      setErrorEliminar(mensajeError(error));

    } finally {
      bloqueoRef.current = false;
      setEliminando(false);
    }
  };

  // FILTROS

  const gastosFiltrados = gastos.filter(gasto => {
    const coincideBusqueda = [
      nombreTipo(gasto),
      gasto.descripcion,
      gasto.monto,
      formatoFecha(gasto.fecha)
    ].some(valor =>
      normalizar(valor).includes(
        normalizar(busqueda)
      )
    );

    const coincideCategoria =
      !filtroCategoria ||
      String(obtenerIdCategoria(gasto)) ===
        String(filtroCategoria);

    const coincideMes =
      !filtroMes ||
      String(gasto.fecha || '').slice(0, 7) === filtroMes;

    return (
      coincideBusqueda &&
      coincideCategoria &&
      coincideMes
    );
  });

  const totalFiltrado = sumarGastos(gastosFiltrados);

  const totalPaginas = Math.max(
    1,
    Math.ceil(gastosFiltrados.length / POR_PAGINA)
  );

  const paginaActual = Math.min(
    pagina,
    totalPaginas
  );

  const inicio = (paginaActual - 1) * POR_PAGINA;

  const gastosVisibles = gastosFiltrados.slice(
    inicio,
    inicio + POR_PAGINA
  );

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroCategoria('');
    setFiltroMes('');
    setPagina(1);
  };

  const hayModal =
    categoriaModal || gastoEliminar !== null;

  return (
    <main className="gastos-page">

      <div inert={hayModal ? true : undefined}>

        {/* ENCABEZADO */}

        <header className="gastos-header">
          <div>
            <span className="gastos-eyebrow">
              CONTROL FINANCIERO
            </span>

            <h1>Gastos y Egresos</h1>

            <p>
              Registra y controla los gastos de FOCARELA.
            </p>
          </div>

          <button
            type="button"
            className="gastos-btn gastos-btn-secondary"
            onClick={cargarDatos}
            disabled={cargando || ocupado}
          >
            {cargando
              ? 'Actualizando...'
              : 'Actualizar datos'}
          </button>
        </header>

        {/* MENSAJES */}

        {mensaje && (
          <div
            className={`gastos-alert ${mensaje.tipo}`}
            role={mensaje.tipo === 'error' ? 'alert' : 'status'}
          >
            <span>{mensaje.texto}</span>

            <button
              type="button"
              onClick={() => setMensaje(null)}
              aria-label="Cerrar mensaje"
            >
              ×
            </button>
          </div>
        )}

        {errorCarga && (
          <div className="gastos-alert error" role="alert">
            <div>
              <strong>
                No se pudo actualizar la información
              </strong>

              <p>{errorCarga}</p>

              {datosCargados && (
                <p>
                  Se muestran los últimos datos disponibles.
                </p>
              )}
            </div>

            <button
              type="button"
              className="gastos-btn gastos-btn-secondary"
              onClick={cargarDatos}
              disabled={cargando || ocupado}
            >
              Reintentar
            </button>
          </div>
        )}

        {/* FORMULARIO Y RESUMEN */}

        <section className="gastos-grid">

          <form
            className={`gastos-card ${
              editandoId !== null ? 'modo-edicion' : ''
            }`}
            onSubmit={guardarGasto}
            ref={formularioRef}
          >
            <div className="gastos-card-heading">
              <div>
                <h3>
                  {editandoId !== null
                    ? 'Editar gasto'
                    : 'Registrar gasto'}
                </h3>

                <p>
                  {editandoId !== null
                    ? 'Modifica los datos del gasto seleccionado.'
                    : 'Completa los datos del nuevo egreso.'}
                </p>
              </div>

              {editandoId !== null && (
                <span className="gastos-edit-badge">
                  Editando
                </span>
              )}
            </div>

            {errorFormulario && (
              <div
                className="gastos-alert error"
                role="alert"
              >
                {errorFormulario}
              </div>
            )}

            <fieldset
              className="gastos-fieldset"
              disabled={ocupado || cargando || !datosCargados}
            >
              <div className="form-row">

                <div className="form-field">
                  <label htmlFor="gasto-fecha">
                    Fecha *
                  </label>

                  <input
                    id="gasto-fecha"
                    type="date"
                    value={fecha}
                    max={fechaActual()}
                    onChange={e => setFecha(e.target.value)}
                    required
                  />
                </div>

                <div className="form-field">
                  <label htmlFor="gasto-categoria">
                    Categoría *
                  </label>

                  <div className="tipo-select-row">
                    <select
                      id="gasto-categoria"
                      value={categoriaSeleccionada}
                      onChange={e =>
                        setCategoriaSeleccionada(e.target.value)
                      }
                      required
                    >
                      <option value="">
                        Seleccionar categoría
                      </option>

                      {categorias.map(categoria => (
                        <option
                          key={categoria.idCategoriaGasto}
                          value={categoria.idCategoriaGasto}
                        >
                          {categoria.nombre}
                        </option>
                      ))}
                    </select>

                    <button
                      type="button"
                      className="add-tipo-btn"
                      onClick={abrirCategoria}
                      title="Crear categoría"
                      aria-label="Crear nueva categoría de gasto"
                    >
                      +
                    </button>
                  </div>

                  {categorias.length === 0 && (
                    <small className="gastos-help">
                      Utiliza el botón + para crear una categoría.
                    </small>
                  )}
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="gasto-monto">
                  Monto *
                </label>

                <div className="gastos-money-input">
                  <span>S/</span>

                  <input
                    id="gasto-monto"
                    type="number"
                    inputMode="decimal"
                    placeholder="0.00"
                    min="0.01"
                    step="0.01"
                    value={monto}
                    ref={montoRef}
                    onChange={e => setMonto(e.target.value)}
                    required
                  />
                </div>
              </div>

              <div className="form-field">
                <label htmlFor="gasto-descripcion">
                  Descripción
                </label>

                <textarea
                  id="gasto-descripcion"
                  placeholder="Ej. Compra de harina y queso"
                  value={descripcion}
                  onChange={e => setDescripcion(e.target.value)}
                  maxLength={200}
                  rows={3}
                />

                <small className="gastos-counter">
                  {descripcion.length}/200 caracteres
                </small>
              </div>

              <p className="gastos-help">
                * Campos obligatorios.
              </p>

              <div className="gastos-form-actions">
                {editandoId !== null && (
                  <button
                    type="button"
                    className="gastos-btn gastos-btn-secondary"
                    onClick={cancelarEdicion}
                  >
                    Cancelar edición
                  </button>
                )}

                <button
                  className="guardar-gasto-btn"
                  type="submit"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando...'
                    : editandoId !== null
                      ? 'Guardar cambios'
                      : 'Registrar gasto'}
                </button>
              </div>
            </fieldset>
          </form>

          {/* RESUMEN MENSUAL */}

          <article
            className="gastos-card resumen-card"
            aria-busy={cargando}
          >
            <div className="gastos-card-heading">
              <div>
                <h3>Resumen mensual</h3>
                <p className="gastos-mes">{nombreMes}</p>
              </div>

              <span
                className="gastos-summary-icon"
                aria-hidden="true"
              >
                S/
              </span>
            </div>

            <span className="gastos-total-label">
              Total de egresos del mes
            </span>

            <p className="total-mes">
              {datosCargados ? soles(totalMes) : '—'}
            </p>

            <div className="gastos-summary-count">
              <span>Gastos registrados</span>

              <strong>
                {datosCargados ? gastosDelMes.length : '—'}
              </strong>
            </div>

            <h4 className="gastos-desglose-title">
              Distribución por categoría
            </h4>

            {!datosCargados ? (
              <p className="gastos-empty">
                {cargando
                  ? 'Cargando resumen...'
                  : 'Resumen no disponible.'}
              </p>

            ) : desglose.length === 0 ? (
              <div className="gastos-empty">
                No hay gastos registrados durante este mes.
              </div>

            ) : (
              <div className="desglose-tipo">
                {desglose.map(([nombre, centimos]) => {
                  const importe = centimos / 100;

                  const porcentaje = totalMes > 0
                    ? (importe / totalMes) * 100
                    : 0;

                  return (
                    <div
                      className="desglose-item"
                      key={nombre}
                    >
                      <div className="desglose-info">
                        <span>{nombre}</span>

                        <strong className="desglose-monto">
                          {soles(importe)}
                        </strong>
                      </div>

                      <div className="desglose-progress">
                        <div
                          className="desglose-progress-fill"
                          style={{
                            width: `${Math.min(
                              100,
                              Math.max(0, porcentaje)
                            )}%`
                          }}
                        />
                      </div>

                      <small>
                        {porcentaje.toFixed(1)}% del total
                      </small>
                    </div>
                  );
                })}
              </div>
            )}
          </article>
        </section>

        {/* HISTORIAL */}

        <section className="gastos-card historial-card">
          <div className="gastos-card-heading">
            <div>
              <h3>Historial de gastos</h3>

              <p>
                Consulta, filtra y administra los egresos registrados.
              </p>
            </div>

            <span className="gastos-count">
              {datosCargados ? gastosFiltrados.length : '—'}
              {' '}registros
            </span>
          </div>

          {/* FILTROS */}

          <div className="gastos-filtros">
            <div className="form-field">
              <label htmlFor="gasto-busqueda">
                Buscar gasto
              </label>

              <input
                id="gasto-busqueda"
                type="search"
                placeholder="Descripción o categoría..."
                value={busqueda}
                onChange={e => {
                  setBusqueda(e.target.value);
                  setPagina(1);
                }}
              />
            </div>

            <div className="form-field">
              <label htmlFor="gasto-filtro-categoria">
                Categoría
              </label>

              <select
                id="gasto-filtro-categoria"
                value={filtroCategoria}
                onChange={e => {
                  setFiltroCategoria(e.target.value);
                  setPagina(1);
                }}
              >
                <option value="">
                  Todas las categorías
                </option>

                {categorias.map(categoria => (
                  <option
                    key={categoria.idCategoriaGasto}
                    value={categoria.idCategoriaGasto}
                  >
                    {categoria.nombre}
                  </option>
                ))}
              </select>
            </div>

            <div className="form-field">
              <label htmlFor="gasto-filtro-mes">
                Periodo
              </label>

              <input
                id="gasto-filtro-mes"
                type="month"
                value={filtroMes}
                onChange={e => {
                  setFiltroMes(e.target.value);
                  setPagina(1);
                }}
              />
            </div>

            <button
              type="button"
              className="gastos-btn gastos-btn-secondary"
              onClick={limpiarFiltros}
              disabled={
                !busqueda &&
                !filtroCategoria &&
                !filtroMes
              }
            >
              Limpiar filtros
            </button>
          </div>

          <div className="gastos-filter-summary">
            <span>
              {filtroMes
                ? 'Total del periodo filtrado'
                : 'Total de los resultados'}
            </span>

            <strong>
              {datosCargados ? soles(totalFiltrado) : '—'}
            </strong>
          </div>

          {/* TABLA */}

          {cargando && !datosCargados ? (
            <div className="gastos-empty" role="status">
              Cargando gastos...
            </div>

          ) : !datosCargados ? (
            <div className="gastos-empty">
              <strong>Información no disponible</strong>

              <p>
                Actualiza los datos para consultar el historial.
              </p>

              <button
                type="button"
                className="gastos-btn gastos-btn-secondary"
                onClick={cargarDatos}
              >
                Reintentar
              </button>
            </div>

          ) : gastosFiltrados.length === 0 ? (
            <div className="gastos-empty">
              <strong>
                {gastos.length === 0
                  ? 'No hay gastos registrados'
                  : 'No se encontraron resultados'}
              </strong>

              <p>
                {gastos.length === 0
                  ? 'Registra tu primer gasto utilizando el formulario.'
                  : 'Cambia los filtros para consultar otros gastos.'}
              </p>

              {gastos.length > 0 && (
                <button
                  type="button"
                  className="gastos-btn gastos-btn-secondary"
                  onClick={limpiarFiltros}
                >
                  Ver todos los gastos
                </button>
              )}
            </div>

          ) : (
            <>
              <div
                className="gastos-table-scroll"
                role="region"
                aria-label="Tabla del historial de gastos"
                tabIndex={0}
              >
                <table className="gastos-table">
                  <thead>
                    <tr>
                      <th scope="col">FECHA</th>
                      <th scope="col">CATEGORÍA</th>
                      <th scope="col">DESCRIPCIÓN</th>
                      <th scope="col">MONTO</th>
                      <th scope="col">ACCIONES</th>
                    </tr>
                  </thead>

                  <tbody>
                    {gastosVisibles.map(gasto => (
                      <tr
                        key={obtenerId(gasto)}
                        className={
                          editandoId !== null &&
                          String(editandoId) ===
                            String(obtenerId(gasto))
                            ? 'gasto-editando'
                            : ''
                        }
                      >
                        <td className="gasto-fecha">
                          {formatoFecha(gasto.fecha)}
                        </td>

                        <td>
                          <span className="tipo-pill">
                            {nombreTipo(gasto)}
                          </span>
                        </td>

                        <td className="gasto-descripcion">
                          {gasto.descripcion &&
                          gasto.descripcion !== '-'
                            ? gasto.descripcion
                            : 'Sin descripción'}
                        </td>

                        <td className="monto-rojo">
                          {soles(gasto.monto)}
                        </td>

                        <td>
                          <div className="gastos-table-actions">
                            <button
                              type="button"
                              className="accion-btn editar"
                              onClick={() => editarGasto(gasto)}
                              disabled={ocupado || cargando}
                              aria-label={`Editar gasto de ${nombreTipo(gasto)} por ${soles(gasto.monto)}`}
                            >
                              Editar
                            </button>

                            <button
                              type="button"
                              className="accion-btn eliminar"
                              onClick={() =>
                                confirmarEliminar(gasto)
                              }
                              disabled={ocupado || cargando}
                              aria-label={`Eliminar gasto de ${nombreTipo(gasto)} por ${soles(gasto.monto)}`}
                            >
                              Eliminar
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* PAGINACIÓN */}

              <footer className="gastos-pagination">
                <span aria-live="polite">
                  Mostrando {inicio + 1}–
                  {Math.min(
                    inicio + POR_PAGINA,
                    gastosFiltrados.length
                  )}
                  {' '}de {gastosFiltrados.length} gastos
                </span>

                <div className="gastos-pagination-controls">
                  <button
                    type="button"
                    onClick={() =>
                      setPagina(paginaActual - 1)
                    }
                    disabled={paginaActual <= 1}
                    aria-label="Página anterior"
                  >
                    ‹
                  </button>

                  <span>
                    Página {paginaActual} de {totalPaginas}
                  </span>

                  <button
                    type="button"
                    onClick={() =>
                      setPagina(paginaActual + 1)
                    }
                    disabled={paginaActual >= totalPaginas}
                    aria-label="Página siguiente"
                  >
                    ›
                  </button>
                </div>
              </footer>
            </>
          )}
        </section>

        <footer className="gastos-footer">
          FOCARELA · Control de gastos y egresos
        </footer>
      </div>

      {/* MODAL NUEVA CATEGORÍA */}

      {categoriaModal && (
        <Modal
          titulo="Nueva categoría de gasto"
          cerrar={cerrarCategoria}
          ocupado={guardandoCategoria}
        >
          <p className="gastos-modal-description">
            Crea una categoría para organizar los gastos del negocio.
          </p>

          {errorCategoria && (
            <div
              className="gastos-alert error"
              role="alert"
            >
              {errorCategoria}
            </div>
          )}

          <form onSubmit={agregarTipo}>
            <fieldset
              className="gastos-fieldset"
              disabled={guardandoCategoria}
            >
              <div className="form-field">
                <label htmlFor="categoria-nombre">
                  Nombre de la categoría *
                </label>

                <input
                  id="categoria-nombre"
                  value={nombreCategoria}
                  onChange={e =>
                    setNombreCategoria(e.target.value)
                  }
                  placeholder="Ej. Insumos"
                  maxLength={100}
                  required
                />
              </div>

              <div className="form-field">
                <label htmlFor="categoria-descripcion">
                  Descripción
                </label>

                <textarea
                  id="categoria-descripcion"
                  value={descripcionCategoria}
                  onChange={e =>
                    setDescripcionCategoria(e.target.value)
                  }
                  placeholder="Describe el tipo de gastos"
                  maxLength={200}
                  rows={3}
                />
              </div>

              <div className="gastos-modal-actions">
                <button
                  type="button"
                  className="gastos-btn gastos-btn-secondary"
                  onClick={cerrarCategoria}
                >
                  Cancelar
                </button>

                <button
                  type="submit"
                  className="gastos-btn gastos-btn-primary"
                >
                  {guardandoCategoria
                    ? 'Creando...'
                    : 'Crear categoría'}
                </button>
              </div>
            </fieldset>
          </form>
        </Modal>
      )}

      {/* MODAL CONFIRMAR ELIMINACIÓN */}

      {gastoEliminar && (
        <Modal
          titulo="Eliminar gasto"
          cerrar={cerrarEliminar}
          ocupado={eliminando}
        >
          <div
            className="gastos-delete-icon"
            aria-hidden="true"
          >
            !
          </div>

          <p className="gastos-modal-description">
            ¿Deseas eliminar este gasto del historial?
            Esta acción no se puede deshacer.
          </p>

          <div className="gastos-delete-detail">
            <div>
              <span>Categoría</span>
              <strong>{nombreTipo(gastoEliminar)}</strong>
            </div>

            <div>
              <span>Fecha</span>
              <strong>
                {formatoFecha(gastoEliminar.fecha)}
              </strong>
            </div>

            <div>
              <span>Monto</span>
              <strong className="monto-rojo">
                {soles(gastoEliminar.monto)}
              </strong>
            </div>

            <div>
              <span>Descripción</span>
              <strong>
                {gastoEliminar.descripcion || 'Sin descripción'}
              </strong>
            </div>
          </div>

          {errorEliminar && (
            <div
              className="gastos-alert error"
              role="alert"
            >
              {errorEliminar}
            </div>
          )}

          <div className="gastos-modal-actions">
            <button
              type="button"
              className="gastos-btn gastos-btn-secondary"
              onClick={cerrarEliminar}
              disabled={eliminando}
            >
              Cancelar
            </button>

            <button
              type="button"
              className="gastos-btn gastos-btn-danger"
              onClick={handleEliminarGasto}
              disabled={eliminando}
            >
              {eliminando
                ? 'Eliminando...'
                : 'Sí, eliminar gasto'}
            </button>
          </div>
        </Modal>
      )}
    </main>
  );
}

export default Gastos;
