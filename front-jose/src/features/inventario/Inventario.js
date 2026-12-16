import { useAvisoResultado } from '../../context/NotificacionesContext';
import React, {
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

import './Inventario.css';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import Loader from '../../components/ui/Loader';
import ErrorMessage from '../../components/ui/ErrorMessage';

import {
  listarInventario,
  crearInventario,
  actualizarInventario,
  eliminarInventario
} from '../../services/api/inventario/apiinventario';

const FORMULARIO_INICIAL = {
  nombreInsumo: '',
  cantidad: '',
  unidadMedida: 'unid',
  stockMinimo: ''
};

const UNIDADES = [
  'unid',
  'kg',
  'g',
  'L',
  'ml',
  'paquetes',
  'bolsas',
  'botellas',
  'latas'
];

const normalizar = valor =>
  String(valor ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const enteroValido = valor =>
  String(valor ?? '').trim() !== '' &&
  Number.isSafeInteger(Number(valor)) &&
  Number(valor) >= 0;

function validarRespuesta(respuesta) {
  const datos = respuesta?.data ?? respuesta;

  if (
    normalizar(datos?.type) === 'error' ||
    datos?.success === false
  ) {
    throw new Error(
      Array.isArray(datos.listMessage)
        ? datos.listMessage.join(' ')
        : datos.message || 'La operación no fue aceptada.'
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
    return 'Existe un conflicto con los datos registrados.';
  }

  if (error?.request && !error?.response) {
    return 'No se pudo establecer conexión con el servidor.';
  }

  return error?.message || 'Ocurrió un error inesperado.';
}

function obtenerEstado(item) {
  if (item.cantidad === 0) {
    return 'agotado';
  }

  if (item.cantidad <= item.minimo) {
    return 'critico';
  }

  return 'normal';
}

function convertirInsumo(item) {
  if (
    item.idInventario == null ||
    !enteroValido(item.cantidad) ||
    !enteroValido(item.stockMinimo)
  ) {
    throw new Error(
      'El servidor devolvió datos de inventario inválidos.'
    );
  }

  return {
    id: item.idInventario,
    nombre: item.nombreInsumo || 'Insumo sin nombre',
    cantidad: Number(item.cantidad),
    unidad: item.unidadMedida || 'unid',
    minimo: Number(item.stockMinimo)
  };
}

function Inventario() {
  const [insumos, setInsumos] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [errorCarga, setErrorCarga] = useState('');
  const [errorFormulario, setErrorFormulario] = useState('');
  const [aviso, setAviso] = useAvisoResultado();

  const [ultimaActualizacion, setUltimaActualizacion] =
    useState(null);

  const [busqueda, setBusqueda] = useState('');
  const [filtro, setFiltro] = useState('todos');

  const [dialogo, setDialogo] = useState('');
  const [seleccionado, setSeleccionado] = useState(null);

  const [form, setForm] = useState({
    ...FORMULARIO_INICIAL
  });

  const [tipoAjuste, setTipoAjuste] = useState('entrada');

  const bloqueoCarga = useRef(false);
  const bloqueoOperacion = useRef(false);
  const modalRef = useRef(null);

  // CONSULTAR INVENTARIO

  const cargar = useCallback(async () => {
    if (bloqueoCarga.current) return;

    bloqueoCarga.current = true;

    setCargando(true);
    setErrorCarga('');

    try {
      const respuesta = await listarInventario();

      const datos = validarRespuesta(respuesta);

      if (!Array.isArray(datos)) {
        throw new Error(
          'No se recibió una lista válida de insumos.'
        );
      }

      const registros = datos
        .map(convertirInsumo)
        .sort((a, b) =>
          a.nombre.localeCompare(b.nombre, 'es')
        );

      setInsumos(registros);
      setUltimaActualizacion(new Date());

    } catch (error) {
      setErrorCarga(mensajeError(error));

    } finally {
      bloqueoCarga.current = false;
      setCargando(false);
    }
  }, []);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // INDICADORES

  const agotados = insumos.filter(
    item => obtenerEstado(item) === 'agotado'
  );

  const criticos = insumos.filter(
    item => obtenerEstado(item) === 'critico'
  );

  const normales = insumos.filter(
    item => obtenerEstado(item) === 'normal'
  );

  const requierenReposicion =
    agotados.length + criticos.length;

  const ocupado = cargando || guardando;

  const datosDisponibles =
    ultimaActualizacion !== null;

  // BÚSQUEDA Y FILTROS

  const filtrados = insumos.filter(item => {
    const estado = obtenerEstado(item);

    const coincideTexto = [
      item.nombre,
      item.unidad
    ].some(valor =>
      normalizar(valor).includes(normalizar(busqueda))
    );

    const coincideFiltro =
      filtro === 'todos' ||
      filtro === estado;

    return coincideTexto && coincideFiltro;
  });

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltro('todos');
  };

  // FORMULARIO

  const cambiarCampo = (campo, valor) => {
    setForm(anterior => ({
      ...anterior,
      [campo]: valor
    }));

    setErrorFormulario('');
  };

  const abrirNuevo = () => {
    if (ocupado || errorCarga) return;

    setSeleccionado(null);
    setForm({ ...FORMULARIO_INICIAL });
    setErrorFormulario('');
    setAviso('');
    setDialogo('nuevo');
  };

  const abrirEdicion = item => {
    if (ocupado || errorCarga) return;

    setSeleccionado(item);

    setForm({
      nombreInsumo: item.nombre,
      cantidad: String(item.cantidad),
      unidadMedida: item.unidad,
      stockMinimo: String(item.minimo)
    });

    setErrorFormulario('');
    setAviso('');
    setDialogo('editar');
  };

  const abrirAjuste = item => {
    if (ocupado || errorCarga) return;

    setSeleccionado(item);

    setForm({
      ...FORMULARIO_INICIAL,
      unidadMedida: item.unidad
    });

    setTipoAjuste('entrada');
    setErrorFormulario('');
    setAviso('');
    setDialogo('ajustar');
  };

  const abrirEliminar = item => {
    if (ocupado || errorCarga) return;

    setSeleccionado(item);
    setErrorFormulario('');
    setAviso('');
    setDialogo('eliminar');
  };

  const cerrarDialogo = () => {
    if (bloqueoOperacion.current) return;

    setDialogo('');
    setSeleccionado(null);
    setErrorFormulario('');
    setForm({ ...FORMULARIO_INICIAL });
  };

  // MODAL ACCESIBLE

  useEffect(() => {
    if (!dialogo) return;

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
  }, [dialogo]);

  // CALCULAR EXISTENCIA DESPUÉS DEL AJUSTE

  const cantidadAjuste = enteroValido(form.cantidad)
    ? Number(form.cantidad)
    : 0;

  const nuevoStock = seleccionado
    ? seleccionado.cantidad +
      (tipoAjuste === 'entrada'
        ? cantidadAjuste
        : -cantidadAjuste)
    : 0;

  // VALIDACIONES

  function validarFormulario() {
    if (dialogo === 'ajustar') {
      if (
        !enteroValido(form.cantidad) ||
        Number(form.cantidad) <= 0
      ) {
        return 'Ingresa una cantidad entera mayor que cero.';
      }

      if (nuevoStock < 0) {
        return 'La salida supera la existencia disponible.';
      }

      if (!Number.isSafeInteger(nuevoStock)) {
        return 'La cantidad resultante supera el límite permitido.';
      }

      return '';
    }

    const nombre = form.nombreInsumo.trim();

    if (!nombre) {
      return 'Ingresa el nombre del insumo.';
    }

    if (nombre.length > 100) {
      return 'El nombre no debe superar los 100 caracteres.';
    }

    const duplicado = insumos.some(item =>
      normalizar(item.nombre) === normalizar(nombre) &&
      item.id !== seleccionado?.id
    );

    if (duplicado) {
      return 'Ya existe un insumo registrado con ese nombre.';
    }

    if (!enteroValido(form.cantidad)) {
      return 'Ingresa una existencia entera mayor o igual a cero.';
    }

    if (!form.unidadMedida) {
      return 'Selecciona una unidad de medida.';
    }

    if (!enteroValido(form.stockMinimo)) {
      return 'Ingresa un stock mínimo entero mayor o igual a cero.';
    }

    return '';
  }

  // GUARDAR INSUMO O AJUSTAR EXISTENCIA

  async function guardar(evento) {
    evento.preventDefault();

    if (
      bloqueoOperacion.current ||
      bloqueoCarga.current ||
      errorCarga
    ) {
      return;
    }

    setErrorFormulario('');

    const error = validarFormulario();

    if (error) {
      setErrorFormulario(error);
      return;
    }

    bloqueoOperacion.current = true;
    setGuardando(true);

    try {
      let respuesta;

      if (dialogo === 'nuevo') {
        respuesta = await crearInventario({
          nombreInsumo: form.nombreInsumo.trim(),
          cantidad: Number(form.cantidad),
          unidadMedida: form.unidadMedida,
          stockMinimo: Number(form.stockMinimo)
        });

      } else {
        // Verificar que otro usuario no haya modificado el insumo.

        const datos = validarRespuesta(
          await listarInventario()
        );

        if (!Array.isArray(datos)) {
          throw new Error(
            'No se pudo verificar la existencia actual.'
          );
        }

        const registro = datos.find(
          item => item.idInventario === seleccionado.id
        );

        if (!registro) {
          throw new Error(
            'El insumo ya no existe. Cierra esta ventana y actualiza el inventario.'
          );
        }

        const actual = convertirInsumo(registro);

        if (
          actual.cantidad !== seleccionado.cantidad ||
          actual.nombre !== seleccionado.nombre ||
          actual.unidad !== seleccionado.unidad ||
          actual.minimo !== seleccionado.minimo
        ) {
          throw new Error(
            'El insumo fue modificado por otra operación. Cierra esta ventana, actualiza los datos y vuelve a intentarlo.'
          );
        }

        if (dialogo === 'editar') {
          respuesta = await actualizarInventario(
            seleccionado.id,
            {
              nombreInsumo: form.nombreInsumo.trim(),
              cantidad: Number(form.cantidad),
              unidadMedida: form.unidadMedida,
              stockMinimo: Number(form.stockMinimo)
            }
          );
        }

        if (dialogo === 'ajustar') {
          respuesta = await actualizarInventario(
            seleccionado.id,
            {
              nombreInsumo: actual.nombre,
              cantidad: nuevoStock,
              unidadMedida: actual.unidad,
              stockMinimo: actual.minimo
            }
          );
        }
      }

      const resultado = validarRespuesta(respuesta);

      if (resultado?.idInventario == null) {
        throw new Error(
          'El servidor no confirmó el cambio. Actualiza el inventario antes de repetir la operación.'
        );
      }

      setAviso(
        dialogo === 'nuevo'
          ? 'Insumo registrado correctamente.'
          : dialogo === 'editar'
            ? 'Insumo actualizado correctamente.'
            : tipoAjuste === 'entrada'
              ? 'Entrada de stock aplicada correctamente.'
              : 'Salida de stock aplicada correctamente.'
      );

      setDialogo('');
      setSeleccionado(null);
      setForm({ ...FORMULARIO_INICIAL });

      await cargar();

    } catch (error) {
      setErrorFormulario(mensajeError(error));

    } finally {
      bloqueoOperacion.current = false;
      setGuardando(false);
    }
  }

  // ELIMINAR INSUMO

  async function eliminar() {
    if (
      !seleccionado ||
      bloqueoOperacion.current ||
      bloqueoCarga.current ||
      errorCarga
    ) {
      return;
    }

    bloqueoOperacion.current = true;
    setGuardando(true);
    setErrorFormulario('');

    try {
      const respuesta = await eliminarInventario(
        seleccionado.id
      );

      validarRespuesta(respuesta);

      setAviso(
        `El insumo "${seleccionado.nombre}" fue eliminado correctamente.`
      );

      setDialogo('');
      setSeleccionado(null);

      await cargar();

    } catch (error) {
      setErrorFormulario(mensajeError(error));

    } finally {
      bloqueoOperacion.current = false;
      setGuardando(false);
    }
  }

  const tituloDialogo = {
    nuevo: 'Nuevo insumo',
    editar: 'Editar insumo',
    ajustar: 'Ajustar existencia',
    eliminar: 'Eliminar insumo'
  }[dialogo];

  const opcionesUnidad = Array.from(
    new Set([
      ...UNIDADES,
      form.unidadMedida
    ])
  );

  return (
    <main className="inventario-page">

      {/* ENCABEZADO */}

      <header className="inv-page-heading">
        <div>
          <p className="inv-eyebrow">
            OPERACIONES · EXISTENCIAS
          </p>

          <h1>Inventario</h1>

          <p>
            Controla las existencias y detecta los
            insumos que necesitan reposición.
          </p>
        </div>

        <div className="inv-heading-actions">
          <Button
            type="button"
            className="inv-secondary-button"
            onClick={cargar}
            disabled={ocupado}
          >
            <span aria-hidden="true">↻</span>

            {cargando
              ? 'Actualizando...'
              : 'Actualizar'}
          </Button>

          <Button
            type="button"
            className="inv-primary-button"
            onClick={abrirNuevo}
            disabled={ocupado || Boolean(errorCarga)}
          >
            <span aria-hidden="true">＋</span>
            Nuevo insumo
          </Button>
        </div>
      </header>

      {/* MENSAJES */}

      {errorCarga && (
        <ErrorMessage className="inv-alert inv-alert-error" role="alert">
          <div>
            <strong>No se pudo actualizar el inventario</strong>

            <p>{errorCarga}</p>

            <p>
              Las operaciones permanecerán deshabilitadas
              hasta verificar los datos.
            </p>
          </div>

          <Button
            type="button"
            className="inv-secondary-button"
            onClick={cargar}
            disabled={ocupado}
          >
            Reintentar
          </Button>
        </ErrorMessage>
      )}

      {aviso && (
        <div className="inv-alert inv-alert-success" role="status">
          <div>
            <strong>Operación completada</strong>
            <p>{aviso}</p>
          </div>

          <Button
            type="button"
            className="inv-alert-close"
            aria-label="Cerrar aviso"
            onClick={() => setAviso('')}
          >
            ×
          </Button>
        </div>
      )}

      {/* INDICADORES */}

      <section
        className="inv-metrics"
        aria-label="Resumen del inventario"
        aria-busy={cargando}
      >
        <article className="inv-metric">
          <span className="inv-metric-icon" aria-hidden="true">
            ▦
          </span>

          <div>
            <span className="inv-metric-label">
              Insumos registrados
            </span>

            <strong>
              {datosDisponibles ? insumos.length : '—'}
            </strong>
          </div>
        </article>

        <article className="inv-metric inv-metric-warning">
          <span className="inv-metric-icon" aria-hidden="true">
            !
          </span>

          <div>
            <span className="inv-metric-label">
              Stock bajo
            </span>

            <strong>
              {datosDisponibles ? criticos.length : '—'}
            </strong>
          </div>
        </article>

        <article className="inv-metric inv-metric-danger">
          <span className="inv-metric-icon" aria-hidden="true">
            ×
          </span>

          <div>
            <span className="inv-metric-label">
              Insumos agotados
            </span>

            <strong>
              {datosDisponibles ? agotados.length : '—'}
            </strong>
          </div>
        </article>

        <article className="inv-metric inv-metric-ok">
          <span className="inv-metric-icon" aria-hidden="true">
            ✓
          </span>

          <div>
            <span className="inv-metric-label">
              Stock suficiente
            </span>

            <strong>
              {datosDisponibles ? normales.length : '—'}
            </strong>
          </div>
        </article>
      </section>

      {/* AVISO DE REPOSICIÓN */}

      {!cargando &&
        !errorCarga &&
        requierenReposicion > 0 && (
          <div className="inv-reposicion">
            <div>
              <strong>
                Atención: {requierenReposicion}{' '}
                {requierenReposicion === 1
                  ? 'insumo necesita reposición'
                  : 'insumos necesitan reposición'}
              </strong>

              <p>
                {criticos.length} con stock bajo y{' '}
                {agotados.length} agotados.
              </p>
            </div>
          </div>
        )}

      {/* LISTADO DE INSUMOS */}

      <section className="inv-panel">

        <div className="inv-panel-heading">
          <div>
            <h2>Listado de insumos</h2>

            <p aria-live="polite">
              {filtrados.length} de {insumos.length} registros
            </p>
          </div>

          <span
            className={`inv-live-tag ${
              cargando
                ? 'loading'
                : errorCarga
                  ? 'offline'
                  : 'online'
            }`}
            role="status"
          >
            <i aria-hidden="true" />

            {cargando
              ? 'Consultando servidor...'
              : errorCarga
                ? 'Datos sin verificar'
                : ultimaActualizacion
                  ? `Actualizado a las ${
                      ultimaActualizacion.toLocaleTimeString(
                        'es-PE',
                        {
                          timeZone: 'America/Lima',
                          hour: '2-digit',
                          minute: '2-digit',
                          hour12: false
                        }
                      )
                    }`
                  : 'Sin actualizar'}
          </span>
        </div>

        {/* BÚSQUEDA Y FILTROS */}

        <div className="inv-toolbar">

          <div className="inv-search-group">
            <label htmlFor="inv-busqueda">
              Buscar insumo
            </label>

            <div className="inv-search">
              <span aria-hidden="true">⌕</span>

              <Input
                id="inv-busqueda"
                type="search"
                value={busqueda}
                onChange={evento =>
                  setBusqueda(evento.target.value)
                }
                placeholder="Ej. Harina, mozzarella..."
              />
            </div>
          </div>

          <div className="inv-filter-group">
            <span className="inv-filter-label">
              Estado del stock
            </span>

            <div
              className="inv-filter"
              role="group"
              aria-label="Filtrar por estado del stock"
            >
              {[
                {
                  valor: 'todos',
                  texto: 'Todos'
                },
                {
                  valor: 'critico',
                  texto: 'Stock bajo'
                },
                {
                  valor: 'agotado',
                  texto: 'Agotados'
                },
                {
                  valor: 'normal',
                  texto: 'Suficiente'
                }
              ].map(opcion => (
                <Button
                  key={opcion.valor}
                  type="button"
                  className={
                    filtro === opcion.valor
                      ? 'selected'
                      : ''
                  }
                  aria-pressed={filtro === opcion.valor}
                  onClick={() => setFiltro(opcion.valor)}
                >
                  {opcion.texto}
                </Button>
              ))}
            </div>
          </div>

          <Button
            type="button"
            className="inv-secondary-button"
            onClick={limpiarFiltros}
            disabled={!busqueda && filtro === 'todos'}
          >
            Limpiar filtros
          </Button>

        </div>

        {/* ESTADOS DE CARGA Y RESULTADOS */}

        {cargando ? (
          <Loader className="inv-empty" role="status">
            <span
              className="inv-spinner"
              aria-hidden="true"
            />

            <strong>Cargando inventario...</strong>

            <p>Consultando las existencias registradas.</p>
          </Loader>

        ) : errorCarga && !datosDisponibles ? (
          <div className="inv-empty">
            <strong>Inventario no disponible</strong>

            <p>
              Revisa tu conexión e intenta nuevamente.
            </p>

            <Button
              type="button"
              className="inv-secondary-button"
              onClick={cargar}
            >
              Reintentar
            </Button>
          </div>

        ) : filtrados.length === 0 ? (
          <div className="inv-empty">

            <span className="inv-empty-icon" aria-hidden="true">
              {insumos.length ? '⌕' : '▦'}
            </span>

            <strong>
              {insumos.length
                ? 'No se encontraron insumos'
                : 'Aún no hay insumos registrados'}
            </strong>

            <p>
              {insumos.length
                ? 'Prueba otra búsqueda o cambia los filtros.'
                : 'Registra tu primer insumo para controlar las existencias.'}
            </p>

            {insumos.length > 0 ? (
              <Button
                type="button"
                className="inv-secondary-button"
                onClick={limpiarFiltros}
              >
                Limpiar filtros
              </Button>
            ) : (
              <Button
                type="button"
                className="inv-primary-button"
                onClick={abrirNuevo}
                disabled={Boolean(errorCarga)}
              >
                Crear primer insumo
              </Button>
            )}

          </div>

        ) : (
          <div
            className="inv-table-wrap"
            role="region"
            aria-label="Tabla de existencias"
            tabIndex={0}
          >
            <DataTable className="inv-table">

              <thead>
                <tr>
                  <th scope="col">INSUMO</th>
                  <th scope="col">EXISTENCIA</th>
                  <th scope="col">STOCK MÍNIMO</th>
                  <th scope="col">ESTADO</th>
                  <th scope="col" className="inv-actions-head">
                    ACCIONES
                  </th>
                </tr>
              </thead>

              <tbody>
                {filtrados.map(item => {
                  const estado = obtenerEstado(item);

                  return (
                    <tr key={item.id}>

                      <td>
                        <div className="inv-name-cell">
                          <span
                            className="inv-item-mark"
                            aria-hidden="true"
                          >
                            {item.nombre
                              .slice(0, 1)
                              .toUpperCase()}
                          </span>

                          <strong>{item.nombre}</strong>
                        </div>
                      </td>

                      <td>
                        <strong
                          className={`inv-quantity ${estado}`}
                        >
                          {item.cantidad}
                        </strong>

                        <span className="inv-unit">
                          {' '}{item.unidad}
                        </span>
                      </td>

                      <td>
                        {item.minimo}

                        <span className="inv-unit">
                          {' '}{item.unidad}
                        </span>
                      </td>

                      <td>
                        <StatusBadge className={`inv-status ${estado}`}>
                          <i aria-hidden="true" />

                          {{
                            agotado: 'Agotado',
                            critico: 'Stock bajo',
                            normal: 'Suficiente'
                          }[estado]}
                        </StatusBadge>
                      </td>

                      <td>
                        <div className="inv-row-actions">

                          <Button
                            type="button"
                            className="inv-adjust-action"
                            aria-label={`Ajustar stock de ${item.nombre}`}
                            onClick={() => abrirAjuste(item)}
                            disabled={ocupado || Boolean(errorCarga)}
                          >
                            Ajustar stock
                          </Button>

                          <Button
                            type="button"
                            aria-label={`Editar ${item.nombre}`}
                            onClick={() => abrirEdicion(item)}
                            disabled={ocupado || Boolean(errorCarga)}
                          >
                            Editar
                          </Button>

                          <Button
                            type="button"
                            className="danger"
                            aria-label={`Eliminar ${item.nombre}`}
                            onClick={() => abrirEliminar(item)}
                            disabled={ocupado || Boolean(errorCarga)}
                          >
                            Eliminar
                          </Button>

                        </div>
                      </td>

                    </tr>
                  );
                })}
              </tbody>

            </DataTable>
          </div>
        )}

        <footer className="inv-table-footer">
          <span>
            Mostrando {filtrados.length} de {insumos.length} insumos.
          </span>

          <span>
            El stock bajo indica que la existencia llegó
            al mínimo establecido.
          </span>
        </footer>

      </section>

      {/* MODALES */}

      {dialogo && (
        <dialog
          ref={modalRef}
          className="inv-dialog"
          aria-labelledby="inv-dialog-title"
          aria-describedby="inv-dialog-description"
          onCancel={evento => {
            evento.preventDefault();
            cerrarDialogo();
          }}
        >

          <header>
            <div>
              <p className="inv-eyebrow">
                GESTIÓN DE INVENTARIO
              </p>

              <h2 id="inv-dialog-title">
                {tituloDialogo}
              </h2>

              <p id="inv-dialog-description">
                {dialogo === 'ajustar'
                  ? 'Registra una entrada o salida de existencias.'
                  : dialogo === 'eliminar'
                    ? 'Confirma la eliminación del insumo.'
                    : 'Completa los datos del insumo.'}
              </p>
            </div>

            <Button
              type="button"
              className="inv-dialog-close"
              aria-label="Cerrar ventana"
              onClick={cerrarDialogo}
              disabled={guardando}
            >
              ×
            </Button>
          </header>

          {dialogo === 'eliminar' ? (
            <div className="inv-delete-content">

              <div className="inv-delete-icon" aria-hidden="true">
                !
              </div>

              <h3>
                ¿Eliminar {seleccionado.nombre}?
              </h3>

              <p>
                Se eliminará el insumo del inventario.
                Esta operación no se puede deshacer
                desde esta pantalla.
              </p>

              <div className="inv-stock-summary">
                <span>Existencia registrada</span>

                <strong>
                  {seleccionado.cantidad}{' '}
                  {seleccionado.unidad}
                </strong>
              </div>

              {errorFormulario && (
                <ErrorMessage
                  className="inv-alert inv-alert-error"
                  role="alert"
                >
                  {errorFormulario}
                </ErrorMessage>
              )}

              <footer>
                <Button
                  type="button"
                  className="inv-secondary-button"
                  onClick={cerrarDialogo}
                  disabled={guardando}
                  autoFocus
                >
                  Cancelar
                </Button>

                <Button
                  type="button"
                  className="inv-danger-button"
                  onClick={eliminar}
                  disabled={guardando}
                >
                  {guardando
                    ? 'Eliminando...'
                    : 'Eliminar insumo'}
                </Button>
              </footer>

            </div>

          ) : (
            <form onSubmit={guardar}>

              <fieldset
                className="inv-form-fields"
                disabled={guardando}
              >

                {dialogo === 'ajustar' ? (
                  <>

                    <div className="inv-stock-summary">
                      <div>
                        <span>Insumo seleccionado</span>

                        <strong>{seleccionado.nombre}</strong>
                      </div>

                      <div>
                        <span>Existencia actual</span>

                        <strong>
                          {seleccionado.cantidad}{' '}
                          {seleccionado.unidad}
                        </strong>
                      </div>
                    </div>

                    <div className="inv-field">
                      <label htmlFor="inv-tipo-ajuste">
                        Tipo de ajuste
                      </label>

                      <select
                        id="inv-tipo-ajuste"
                        value={tipoAjuste}
                        onChange={evento => {
                          setTipoAjuste(evento.target.value);
                          setErrorFormulario('');
                        }}
                        autoFocus
                      >
                        <option value="entrada">
                          Entrada de stock
                        </option>

                        <option value="salida">
                          Salida de stock
                        </option>
                      </select>

                      <small>
                        Entrada para reposiciones y salida
                        para consumo, pérdidas o correcciones.
                      </small>
                    </div>

                    <div className="inv-field">
                      <label htmlFor="inv-cantidad-ajuste">
                        Cantidad ({seleccionado.unidad})
                      </label>

                      <Input
                        id="inv-cantidad-ajuste"
                        type="number"
                        min="1"
                        step="1"
                        max={
                          tipoAjuste === 'salida'
                            ? seleccionado.cantidad
                            : undefined
                        }
                        inputMode="numeric"
                        value={form.cantidad}
                        onChange={evento =>
                          cambiarCampo(
                            'cantidad',
                            evento.target.value
                          )
                        }
                        placeholder="Ej. 10"
                        required
                      />
                    </div>

                    <div
                      className={`inv-stock-result ${
                        nuevoStock < 0 ? 'invalid' : ''
                      }`}
                      aria-live="polite"
                    >
                      <span>Existencia después del ajuste</span>

                      <strong>
                        {nuevoStock} {seleccionado.unidad}
                      </strong>
                    </div>

                    {nuevoStock < 0 ? (
                      <p className="inv-field-error">
                        No puedes retirar más de la
                        existencia disponible.
                      </p>
                    ) : nuevoStock <= seleccionado.minimo ? (
                      <p className="inv-field-warning">
                        El insumo quedará en el mínimo
                        establecido o por debajo de este.
                      </p>
                    ) : null}

                    <small className="inv-help">
                      Este ajuste modifica la existencia actual.
                      No genera un historial de movimientos.
                    </small>

                  </>
                ) : (
                  <>

                    <div className="inv-field">
                      <label htmlFor="inv-nombre">
                        Nombre del insumo
                      </label>

                      <Input
                        id="inv-nombre"
                        value={form.nombreInsumo}
                        onChange={evento =>
                          cambiarCampo(
                            'nombreInsumo',
                            evento.target.value
                          )
                        }
                        maxLength={100}
                        placeholder="Ej. Harina de trigo"
                        autoFocus
                        required
                      />
                    </div>

                    <div className="inv-form-grid">

                      <div className="inv-field">
                        <label htmlFor="inv-cantidad">
                          {dialogo === 'nuevo'
                            ? 'Existencia inicial'
                            : 'Existencia actual'}
                        </label>

                        <Input
                          id="inv-cantidad"
                          type="number"
                          min="0"
                          step="1"
                          inputMode="numeric"
                          value={form.cantidad}
                          onChange={evento =>
                            cambiarCampo(
                              'cantidad',
                              evento.target.value
                            )
                          }
                          placeholder="0"
                          required
                        />
                      </div>

                      <div className="inv-field">
                        <label htmlFor="inv-unidad">
                          Unidad de medida
                        </label>

                        <select
                          id="inv-unidad"
                          value={form.unidadMedida}
                          onChange={evento =>
                            cambiarCampo(
                              'unidadMedida',
                              evento.target.value
                            )
                          }
                          required
                        >
                          {opcionesUnidad.map(unidad => (
                            <option
                              key={unidad}
                              value={unidad}
                            >
                              {unidad}
                            </option>
                          ))}
                        </select>
                      </div>

                    </div>

                    {dialogo === 'editar' &&
                      form.unidadMedida !== seleccionado.unidad && (
                        <p className="inv-field-warning">
                          Cambiar la unidad no convierte
                          automáticamente las cantidades.
                          Revisa la existencia y el stock mínimo.
                        </p>
                      )}

                    <div className="inv-field">
                      <label htmlFor="inv-minimo">
                        Stock mínimo
                      </label>

                      <Input
                        id="inv-minimo"
                        type="number"
                        min="0"
                        step="1"
                        inputMode="numeric"
                        value={form.stockMinimo}
                        onChange={evento =>
                          cambiarCampo(
                            'stockMinimo',
                            evento.target.value
                          )
                        }
                        placeholder="Ej. 5"
                        required
                      />

                      <small>
                        Se mostrará una advertencia cuando
                        la existencia sea igual o menor
                        que esta cantidad.
                      </small>
                    </div>

                  </>
                )}

              </fieldset>

              {errorFormulario && (
                <ErrorMessage
                  className="inv-alert inv-alert-error"
                  role="alert"
                >
                  {errorFormulario}
                </ErrorMessage>
              )}

              <footer>
                <Button
                  type="button"
                  className="inv-secondary-button"
                  onClick={cerrarDialogo}
                  disabled={guardando}
                >
                  Cancelar
                </Button>

                <Button
                  type="submit"
                  className="inv-primary-button"
                  disabled={
                    guardando ||
                    (dialogo === 'ajustar' && nuevoStock < 0)
                  }
                >
                  {guardando
                    ? 'Guardando...'
                    : dialogo === 'nuevo'
                      ? 'Registrar insumo'
                      : dialogo === 'editar'
                        ? 'Guardar cambios'
                        : 'Confirmar ajuste'}
                </Button>
              </footer>

            </form>
          )}

        </dialog>
      )}

      <footer className="inv-page-footer">
        FOCARELA · Control de inventario
      </footer>

    </main>
  );
}

export default Inventario;
