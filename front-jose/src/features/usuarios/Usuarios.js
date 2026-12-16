import { useAvisoResultado } from '../../context/NotificacionesContext';
import React, {
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

import './Usuarios.css';
import Button from '../../components/ui/Button';
import Input from '../../components/ui/Input';
import DataTable from '../../components/ui/DataTable';
import StatusBadge from '../../components/ui/StatusBadge';
import Loader from '../../components/ui/Loader';
import ErrorMessage from '../../components/ui/ErrorMessage';

import {
  listarUsuarios,
  crearUsuario,
  actualizarUsuario,
  eliminarUsuario
} from '../../services/api/usuario/apiusuario';

import { useAuth } from '../../context/AuthContext';
import {
  ROLE_NAMES,
  normalizeRole
} from '../../config/navigation';
import { normalizeText } from '../../utils/format';

const FORMULARIO_INICIAL = {
  nombre: '',
  apellido: '',
  correo: '',
  password: '',
  rol: 'CAJERO',
  estado: true
};

const DESCRIPCION_ROLES = {
  ADMIN: 'Acceso a la administración del sistema.',
  CAJERO: 'Acceso a pedidos, caja y comprobantes.',
  COCINA: 'Acceso a la consulta y gestión de pedidos.'
};

const estaActivo = estado =>
  estado === true ||
  estado === 1 ||
  ['true', '1', 'activo'].includes(
    normalizeText(estado)
  );

const mismoId = (a, b) =>
  a != null &&
  b != null &&
  String(a) === String(b);

function validarRespuesta(respuesta) {
  const datos = respuesta?.data ?? respuesta;

  if (
    normalizeText(datos?.type) === 'error' ||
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
    return 'El correo ya existe o el usuario está relacionado con otros registros.';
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

function convertirUsuario(usuario) {
  if (usuario.idUsuario == null) {
    throw new Error(
      'El servidor devolvió un usuario sin identificador.'
    );
  }

  // No conservar contraseñas en el listado.
  return {
    idUsuario: usuario.idUsuario,
    nombre: usuario.nombre || '',
    apellido: usuario.apellido || '',
    correo: usuario.correo || '',
    rol: normalizeRole(usuario.rol),
    estado: estaActivo(usuario.estado)
  };
}

async function obtenerUsuarios() {
  const datos = validarRespuesta(
    await listarUsuarios()
  );

  if (!Array.isArray(datos)) {
    throw new Error(
      'El servidor devolvió información inválida.'
    );
  }

  return datos
    .map(convertirUsuario)
    .sort((a, b) =>
      `${a.nombre} ${a.apellido}`.localeCompare(
        `${b.nombre} ${b.apellido}`,
        'es'
      )
    );
}

// COMPONENTE PRINCIPAL

function Usuarios() {
  const { usuario: actual } = useAuth();

  const esAdmin =
    normalizeRole(actual?.rol) === 'ADMIN';

  const [usuarios, setUsuarios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);

  const [ultimaActualizacion, setUltimaActualizacion] =
    useState(null);

  const [form, setForm] = useState({
    ...FORMULARIO_INICIAL
  });

  const [dialogo, setDialogo] = useState('');
  const [seleccionado, setSeleccionado] = useState(null);

  const [mostrarPassword, setMostrarPassword] =
    useState(false);

  const [errorCarga, setErrorCarga] = useState('');
  const [errorFormulario, setErrorFormulario] =
    useState('');

  const [aviso, setAviso] = useAvisoResultado();

  const [busqueda, setBusqueda] = useState('');
  const [filtroRol, setFiltroRol] = useState('todos');

  const [filtroEstado, setFiltroEstado] =
    useState('todos');

  const [pagina, setPagina] = useState(1);

  const bloqueoCarga = useRef(false);
  const bloqueoOperacion = useRef(false);
  const modalRef = useRef(null);

  const POR_PAGINA = 8;

  const ocupado = cargando || guardando;

  const datosDisponibles =
    ultimaActualizacion !== null;

  // CONSULTAR USUARIOS

  const cargar = useCallback(async () => {
    if (!esAdmin || bloqueoCarga.current) return;

    bloqueoCarga.current = true;

    setCargando(true);
    setErrorCarga('');

    try {
      const datos = await obtenerUsuarios();

      setUsuarios(datos);
      setUltimaActualizacion(new Date());

    } catch (error) {
      setErrorCarga(mensajeError(error));

    } finally {
      bloqueoCarga.current = false;
      setCargando(false);
    }
  }, [esAdmin]);

  useEffect(() => {
    cargar();
  }, [cargar]);

  // INDICADORES

  const activos = usuarios.filter(
    usuario => usuario.estado
  ).length;

  const inactivos = usuarios.filter(
    usuario => !usuario.estado
  ).length;

  const administradores = usuarios.filter(
    usuario =>
      usuario.rol === 'ADMIN' &&
      usuario.estado
  ).length;

  // PROTECCIÓN DE CUENTAS

  const esCuentaActual = usuario =>
    mismoId(
      usuario?.idUsuario,
      actual?.idUsuario
    );

  const esUltimoAdministrador = (
    usuario,
    lista = usuarios
  ) =>
    usuario?.rol === 'ADMIN' &&
    usuario.estado &&
    lista.filter(
      item =>
        item.rol === 'ADMIN' &&
        item.estado
    ).length <= 1;

  function motivoRestriccion(usuario) {
    if (!actual?.idUsuario) {
      return 'No se pudo identificar la sesión actual.';
    }

    if (esCuentaActual(usuario)) {
      return 'No puedes desactivar ni eliminar tu propia cuenta.';
    }

    if (esUltimoAdministrador(usuario)) {
      return 'Debe permanecer al menos un administrador activo.';
    }

    return '';
  }

  // BÚSQUEDA Y FILTROS

  const usuariosFiltrados = usuarios.filter(usuario => {
    const coincideBusqueda = [
      usuario.nombre,
      usuario.apellido,
      `${usuario.nombre} ${usuario.apellido}`,
      usuario.correo
    ].some(valor =>
      normalizeText(valor).includes(
        normalizeText(busqueda)
      )
    );

    const coincideRol =
      filtroRol === 'todos' ||
      usuario.rol === filtroRol;

    const coincideEstado =
      filtroEstado === 'todos' ||
      (
        filtroEstado === 'activo'
          ? usuario.estado
          : !usuario.estado
      );

    return (
      coincideBusqueda &&
      coincideRol &&
      coincideEstado
    );
  });

  const totalPaginas = Math.max(
    1,
    Math.ceil(
      usuariosFiltrados.length / POR_PAGINA
    )
  );

  const paginaActual = Math.min(
    pagina,
    totalPaginas
  );

  const inicio =
    (paginaActual - 1) * POR_PAGINA;

  const usuariosVisibles =
    usuariosFiltrados.slice(
      inicio,
      inicio + POR_PAGINA
    );

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroRol('todos');
    setFiltroEstado('todos');
    setPagina(1);
  };

  // CONTROL DE FORMULARIOS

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
    setMostrarPassword(false);
    setErrorFormulario('');
    setAviso('');
    setDialogo('nuevo');
  };

  const abrirEdicion = usuario => {
    if (ocupado || errorCarga) return;

    setSeleccionado(usuario);

    setForm({
      nombre: usuario.nombre,
      apellido: usuario.apellido,
      correo: usuario.correo,
      password: '',
      rol: usuario.rol,
      estado: usuario.estado
    });

    setMostrarPassword(false);
    setErrorFormulario('');
    setAviso('');
    setDialogo('editar');
  };

  const abrirConfirmacion = (usuario, accion) => {
    if (ocupado || errorCarga) return;

    setSeleccionado(usuario);
    setErrorFormulario('');
    setAviso('');
    setDialogo(accion);
  };

  const limpiarDialogo = () => {
    setDialogo('');
    setSeleccionado(null);
    setForm({ ...FORMULARIO_INICIAL });
    setMostrarPassword(false);
    setErrorFormulario('');
  };

  const cerrarDialogo = () => {
    if (bloqueoOperacion.current) return;

    limpiarDialogo();
  };

  // MODAL ACCESIBLE

  useEffect(() => {
    if (!dialogo) return;

    const modal = modalRef.current;
    const elementoAnterior = document.activeElement;

    if (!modal) return;

    modal.showModal();

    const campoInicial = modal.querySelector(
      '[data-foco-inicial]'
    );

    campoInicial?.focus();

    return () => {
      if (modal.open) {
        modal.close();
      }

      if (elementoAnterior?.isConnected) {
        elementoAnterior.focus();
      }
    };
  }, [dialogo]);

  // VALIDAR FORMULARIO

  function validarFormulario(lista) {
    if (!form.nombre.trim()) {
      return 'Ingresa el nombre del usuario.';
    }

    if (!form.apellido.trim()) {
      return 'Ingresa el apellido del usuario.';
    }

    const correo =
      form.correo.trim().toLowerCase();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(correo)) {
      return 'Ingresa un correo electrónico válido.';
    }

    const correoDuplicado = lista.some(usuario =>
      usuario.correo.trim().toLowerCase() === correo &&
      !mismoId(
        usuario.idUsuario,
        seleccionado?.idUsuario
      )
    );

    if (correoDuplicado) {
      return 'Ya existe un usuario registrado con ese correo.';
    }

    if (!Object.prototype.hasOwnProperty.call(
      ROLE_NAMES,
      form.rol
    )) {
      return 'Selecciona un rol válido.';
    }

    if (
      dialogo === 'nuevo' ||
      form.password !== ''
    ) {
      if (form.password.length < 8) {
        return 'La contraseña debe tener al menos 8 caracteres.';
      }

      if (form.password.length > 128) {
        return 'La contraseña no debe superar los 128 caracteres.';
      }

      if (!form.password.trim()) {
        return 'La contraseña no puede contener únicamente espacios.';
      }
    }

    if (dialogo === 'editar') {
      const usuario = lista.find(item =>
        mismoId(
          item.idUsuario,
          seleccionado.idUsuario
        )
      );

      if (!usuario) {
        return 'El usuario ya no existe. Actualiza el listado.';
      }

      const pierdePermisos =
        form.rol !== 'ADMIN' ||
        !form.estado;

      if (
        esCuentaActual(usuario) &&
        pierdePermisos
      ) {
        return 'No puedes quitarte los permisos de administrador ni desactivar tu cuenta.';
      }

      if (
        esUltimoAdministrador(usuario, lista) &&
        pierdePermisos
      ) {
        return 'Debe permanecer al menos un administrador activo.';
      }
    }

    return '';
  }

  function verificarCambios(usuario) {
    if (!usuario) {
      throw new Error(
        'El usuario ya no existe. Actualiza el listado.'
      );
    }

    const campos = [
      'nombre',
      'apellido',
      'correo',
      'rol',
      'estado'
    ];

    const modificado = campos.some(
      campo =>
        usuario[campo] !== seleccionado[campo]
    );

    if (modificado) {
      throw new Error(
        'La cuenta fue modificada por otra operación. Cancela, actualiza los datos y vuelve a intentarlo.'
      );
    }
  }

  // CREAR O ACTUALIZAR USUARIO

  async function guardar(evento) {
    evento.preventDefault();

    if (
      bloqueoOperacion.current ||
      bloqueoCarga.current ||
      errorCarga ||
      !esAdmin ||
      !actual?.idUsuario
    ) {
      return;
    }

    setErrorFormulario('');

    const errorLocal = validarFormulario(usuarios);

    if (errorLocal) {
      setErrorFormulario(errorLocal);
      return;
    }

    bloqueoOperacion.current = true;
    setGuardando(true);

    try {
      // Comprobar información reciente antes de modificar.

      const listaActual = await obtenerUsuarios();

      if (dialogo === 'editar') {
        verificarCambios(
          listaActual.find(usuario =>
            mismoId(
              usuario.idUsuario,
              seleccionado.idUsuario
            )
          )
        );
      }

      const errorValidacion =
        validarFormulario(listaActual);

      if (errorValidacion) {
        throw new Error(errorValidacion);
      }

      const payload = {
        nombre: form.nombre.trim(),
        apellido: form.apellido.trim(),
        correo: form.correo.trim().toLowerCase(),

        password:
          dialogo === 'editar' && !form.password
            ? null
            : form.password,

        rol: form.rol,
        estado: form.estado
      };

      const esEdicion = dialogo === 'editar';

      const respuesta = esEdicion
        ? await actualizarUsuario(
            seleccionado.idUsuario,
            payload
          )
        : await crearUsuario(payload);

      const resultado =
        validarRespuesta(respuesta);

      if (resultado?.idUsuario == null) {
        throw new Error(
          'El servidor no confirmó el cambio. Actualiza el listado antes de repetir la operación.'
        );
      }

      limpiarDialogo();
      limpiarFiltros();

      setAviso(
        esEdicion
          ? 'Usuario actualizado correctamente.'
          : 'Usuario registrado correctamente.'
      );

      await cargar();

    } catch (error) {
      setErrorFormulario(
        mensajeError(error)
      );

    } finally {
      bloqueoOperacion.current = false;
      setGuardando(false);
    }
  }

  // ACTIVAR, DESACTIVAR O ELIMINAR

  async function confirmarOperacion() {
    if (
      !seleccionado ||
      bloqueoOperacion.current ||
      bloqueoCarga.current ||
      errorCarga ||
      !esAdmin ||
      !actual?.idUsuario
    ) {
      return;
    }

    bloqueoOperacion.current = true;

    setGuardando(true);
    setErrorFormulario('');

    try {
      const listaActual = await obtenerUsuarios();

      const usuario = listaActual.find(item =>
        mismoId(
          item.idUsuario,
          seleccionado.idUsuario
        )
      );

      verificarCambios(usuario);

      const esEliminar = dialogo === 'eliminar';

      const esDesactivar =
        dialogo === 'desactivar';

      if (esEliminar || esDesactivar) {
        if (esCuentaActual(usuario)) {
          throw new Error(
            'No puedes desactivar ni eliminar tu propia cuenta.'
          );
        }

        if (
          esUltimoAdministrador(
            usuario,
            listaActual
          )
        ) {
          throw new Error(
            'No puedes dejar el sistema sin administradores activos.'
          );
        }
      }

      if (esEliminar) {
        validarRespuesta(
          await eliminarUsuario(usuario.idUsuario)
        );

        setAviso(
          'Usuario eliminado correctamente.'
        );

      } else {
        const respuesta =
          await actualizarUsuario(
            usuario.idUsuario,
            {
              nombre: usuario.nombre,
              apellido: usuario.apellido,
              correo: usuario.correo,
              password: null,
              rol: usuario.rol,
              estado: !esDesactivar
            }
          );

        const resultado =
          validarRespuesta(respuesta);

        if (resultado?.idUsuario == null) {
          throw new Error(
            'No se pudo confirmar el cambio de estado. Actualiza el listado.'
          );
        }

        setAviso(
          esDesactivar
            ? 'La cuenta fue desactivada correctamente.'
            : 'La cuenta fue activada correctamente.'
        );
      }

      limpiarDialogo();

      await cargar();

    } catch (error) {
      setErrorFormulario(
        mensajeError(error)
      );

    } finally {
      bloqueoOperacion.current = false;
      setGuardando(false);
    }
  }

  // CONFIGURACIÓN DE MODALES

  const esFormulario =
    dialogo === 'nuevo' ||
    dialogo === 'editar';

  const tituloDialogo = {
    nuevo: 'Nuevo usuario',
    editar: 'Editar usuario',
    activar: 'Activar cuenta',
    desactivar: 'Desactivar cuenta',
    eliminar: 'Eliminar usuario'
  }[dialogo];

  const protegerRol =
    dialogo === 'editar' &&
    (
      esCuentaActual(seleccionado) ||
      esUltimoAdministrador(seleccionado)
    );

  const operacionesBloqueadas =
    ocupado ||
    Boolean(errorCarga) ||
    !actual?.idUsuario;

  const indicadores = [
    {
      titulo: 'Usuarios registrados',
      valor: usuarios.length,
      icono: '♙',
      clase: ''
    },
    {
      titulo: 'Cuentas activas',
      valor: activos,
      icono: '✓',
      clase: 'verde'
    },
    {
      titulo: 'Cuentas inactivas',
      valor: inactivos,
      icono: '−',
      clase: 'gris'
    },
    {
      titulo: 'Administradores activos',
      valor: administradores,
      icono: '★',
      clase: 'naranja'
    }
  ];

  // CONTROL DE ACCESO

  if (!esAdmin) {
    return (
      <main className="usuarios-page">
        <section className="usuarios-card usuarios-empty">
          <h1>Acceso no disponible</h1>

          <p>
            Solo los administradores pueden gestionar
            las cuentas de usuario.
          </p>
        </section>
      </main>
    );
  }

  return (
    <main className="usuarios-page">

      {/* ENCABEZADO */}

      <header className="usuarios-heading">
        <div>
          <p className="usuarios-eyebrow">
            ADMINISTRACIÓN
          </p>

          <h1>Usuarios y permisos</h1>

          <p>
            Administra las cuentas y los permisos
            de acceso a FOCARELA.
          </p>
        </div>

        <div className="usuarios-heading-actions">

          <Button
            type="button"
            className="btn-secondary"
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
            className="btn-primary"
            onClick={abrirNuevo}
            disabled={operacionesBloqueadas}
          >
            <span aria-hidden="true">＋</span>
            Nuevo usuario
          </Button>

        </div>
      </header>

      {/* MENSAJES */}

      {errorCarga && (
        <ErrorMessage className="form-alert" role="alert">
          <div>
            <strong>
              No se pudo actualizar el listado
            </strong>

            <p>{errorCarga}</p>

            {datosDisponibles && (
              <p>
                Se conservan los últimos datos disponibles.
                Las operaciones están deshabilitadas.
              </p>
            )}
          </div>

          <Button
            type="button"
            className="btn-secondary"
            onClick={cargar}
            disabled={ocupado}
          >
            Reintentar
          </Button>
        </ErrorMessage>
      )}

      {aviso && (
        <div className="form-success" role="status">
          <div>
            <strong>Operación completada</strong>
            <p>{aviso}</p>
          </div>

          <Button
            type="button"
            className="usuarios-alert-close"
            onClick={() => setAviso('')}
            aria-label="Cerrar mensaje"
          >
            ×
          </Button>
        </div>
      )}

      {/* INDICADORES */}

      <section
        className="usuarios-stats"
        aria-label="Resumen de usuarios"
        aria-busy={cargando}
      >
        {indicadores.map(indicador => (
          <article
            className="usuarios-stat"
            key={indicador.titulo}
          >
            <span
              className={`usuarios-stat-icon ${indicador.clase}`}
              aria-hidden="true"
            >
              {indicador.icono}
            </span>

            <div>
              <span className="usuarios-stat-label">
                {indicador.titulo}
              </span>

              <strong
                className={`usuarios-stat-value ${indicador.clase}`}
              >
                {datosDisponibles
                  ? indicador.valor
                  : '—'}
              </strong>
            </div>
          </article>
        ))}
      </section>

      {/* LISTADO DE USUARIOS */}

      <section className="usuarios-card">

        <header className="usuarios-card-heading">
          <div>
            <h2>Listado de usuarios</h2>

            <p>
              Consulta las cuentas registradas
              y administra sus accesos.
            </p>
          </div>

          <span className="usuarios-update" role="status">
            <i
              className={
                cargando
                  ? 'loading'
                  : errorCarga
                    ? 'warning'
                    : 'online'
              }
              aria-hidden="true"
            />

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
        </header>

        {/* FILTROS */}

        <div className="usuarios-filtros">

          <div className="usuarios-field">
            <label htmlFor="usuario-busqueda">
              Buscar usuario
            </label>

            <Input
              id="usuario-busqueda"
              type="search"
              placeholder="Nombre o correo..."
              value={busqueda}
              onChange={evento => {
                setBusqueda(evento.target.value);
                setPagina(1);
              }}
            />
          </div>

          <div className="usuarios-field">
            <label htmlFor="usuario-filtro-rol">
              Rol
            </label>

            <select
              id="usuario-filtro-rol"
              value={filtroRol}
              onChange={evento => {
                setFiltroRol(evento.target.value);
                setPagina(1);
              }}
            >
              <option value="todos">
                Todos los roles
              </option>

              {Object.entries(ROLE_NAMES).map(
                ([valor, nombre]) => (
                  <option key={valor} value={valor}>
                    {nombre}
                  </option>
                )
              )}
            </select>
          </div>

          <div className="usuarios-field">
            <label htmlFor="usuario-filtro-estado">
              Estado
            </label>

            <select
              id="usuario-filtro-estado"
              value={filtroEstado}
              onChange={evento => {
                setFiltroEstado(evento.target.value);
                setPagina(1);
              }}
            >
              <option value="todos">
                Todos los estados
              </option>

              <option value="activo">
                Activo
              </option>

              <option value="inactivo">
                Inactivo
              </option>
            </select>
          </div>

          <Button
            type="button"
            className="btn-secondary"
            onClick={limpiarFiltros}
            disabled={
              !busqueda &&
              filtroRol === 'todos' &&
              filtroEstado === 'todos'
            }
          >
            Limpiar filtros
          </Button>

        </div>

        {/* TABLA */}

        {cargando ? (
          <Loader className="usuarios-empty" role="status">
            <span
              className="usuarios-spinner"
              aria-hidden="true"
            />

            <strong>Cargando usuarios...</strong>

            <p>
              Consultando las cuentas registradas.
            </p>
          </Loader>

        ) : errorCarga && !datosDisponibles ? (
          <div className="usuarios-empty">
            <strong>Usuarios no disponibles</strong>

            <p>
              Actualiza los datos para consultar
              el listado de usuarios.
            </p>

            <Button
              type="button"
              className="btn-secondary"
              onClick={cargar}
            >
              Reintentar
            </Button>
          </div>

        ) : usuariosFiltrados.length === 0 ? (
          <div className="usuarios-empty">

            <strong>
              {usuarios.length
                ? 'No se encontraron usuarios'
                : 'No hay usuarios registrados'}
            </strong>

            <p>
              {usuarios.length
                ? 'Prueba con otro nombre, correo o cambia los filtros.'
                : 'Registra una cuenta para comenzar.'}
            </p>

            <Button
              type="button"
              className="btn-secondary"
              onClick={
                usuarios.length
                  ? limpiarFiltros
                  : abrirNuevo
              }
              disabled={
                !usuarios.length &&
                operacionesBloqueadas
              }
            >
              {usuarios.length
                ? 'Limpiar filtros'
                : 'Registrar usuario'}
            </Button>

          </div>

        ) : (
          <>

            <div
              className="table-scroll"
              role="region"
              aria-label="Tabla de usuarios registrados"
              tabIndex={0}
            >
              <DataTable className="usuarios-table">

                <thead>
                  <tr>
                    <th scope="col">Usuario</th>
                    <th scope="col">Correo electrónico</th>
                    <th scope="col">Rol</th>
                    <th scope="col">Estado</th>
                    <th scope="col">Acciones</th>
                  </tr>
                </thead>

                <tbody>
                  {usuariosVisibles.map(usuario => {
                    const propia =
                      esCuentaActual(usuario);

                    const restriccion =
                      motivoRestriccion(usuario);

                    const iniciales =
                      `${usuario.nombre.charAt(0)}${usuario.apellido.charAt(0)}`
                        .toUpperCase() || 'U';

                    return (
                      <tr key={usuario.idUsuario}>

                        <td>
                          <div className="usuario-identidad">

                            <span
                              className="usuario-avatar"
                              aria-hidden="true"
                            >
                              {iniciales}
                            </span>

                            <div>
                              <strong className="td-nombre">
                                {usuario.nombre}{' '}
                                {usuario.apellido}
                              </strong>

                              {propia && (
                                <small className="usuario-propio">
                                  Tu cuenta
                                </small>
                              )}
                            </div>

                          </div>
                        </td>

                        <td className="td-correo">
                          {usuario.correo}
                        </td>

                        <td>
                          <StatusBadge
                            className={`badge-rol rol-${
                              usuario.rol.toLowerCase()
                            }`}
                          >
                            {ROLE_NAMES[usuario.rol] ||
                              usuario.rol ||
                              'Sin rol'}
                          </StatusBadge>
                        </td>

                        <td>
                          <StatusBadge
                            className={`badge-estado ${
                              usuario.estado
                                ? 'activo'
                                : 'inactivo'
                            }`}
                          >
                            <span
                              className="dot"
                              aria-hidden="true"
                            />

                            {usuario.estado
                              ? 'Activo'
                              : 'Inactivo'}
                          </StatusBadge>
                        </td>

                        <td>
                          <div className="action-buttons">

                            <Button
                              type="button"
                              className="btn-action btn-edit"
                              onClick={() =>
                                abrirEdicion(usuario)
                              }
                              disabled={operacionesBloqueadas}
                              aria-label={`Editar ${usuario.correo}`}
                            >
                              Editar
                            </Button>

                            <Button
                              type="button"
                              className={`btn-action ${
                                usuario.estado
                                  ? 'btn-deactivate'
                                  : 'btn-activate'
                              }`}
                              disabled={
                                operacionesBloqueadas ||
                                (
                                  usuario.estado &&
                                  Boolean(restriccion)
                                )
                              }
                              onClick={() =>
                                abrirConfirmacion(
                                  usuario,
                                  usuario.estado
                                    ? 'desactivar'
                                    : 'activar'
                                )
                              }
                              aria-label={`${
                                usuario.estado
                                  ? 'Desactivar'
                                  : 'Activar'
                              } ${usuario.correo}`}
                            >
                              {usuario.estado
                                ? 'Desactivar'
                                : 'Activar'}
                            </Button>

                            <Button
                              type="button"
                              className="btn-action btn-delete"
                              onClick={() =>
                                abrirConfirmacion(
                                  usuario,
                                  'eliminar'
                                )
                              }
                              disabled={
                                operacionesBloqueadas ||
                                Boolean(restriccion)
                              }
                              aria-label={`Eliminar ${usuario.correo}`}
                            >
                              Eliminar
                            </Button>

                          </div>

                          {restriccion && (
                            <small className="usuario-restriccion">
                              {restriccion}
                            </small>
                          )}
                        </td>

                      </tr>
                    );
                  })}
                </tbody>

              </DataTable>
            </div>

            {/* PAGINACIÓN */}

            <footer className="usuarios-pagination">

              <span aria-live="polite">
                Mostrando {inicio + 1}–
                {Math.min(
                  inicio + POR_PAGINA,
                  usuariosFiltrados.length
                )}
                {' '}de {usuariosFiltrados.length} usuarios
              </span>

              <div className="usuarios-pagination-controls">

                <Button
                  type="button"
                  onClick={() =>
                    setPagina(paginaActual - 1)
                  }
                  disabled={paginaActual <= 1}
                  aria-label="Página anterior"
                >
                  ‹
                </Button>

                <span>
                  Página {paginaActual} de {totalPaginas}
                </span>

                <Button
                  type="button"
                  onClick={() =>
                    setPagina(paginaActual + 1)
                  }
                  disabled={
                    paginaActual >= totalPaginas
                  }
                  aria-label="Página siguiente"
                >
                  ›
                </Button>

              </div>
            </footer>
          </>
        )}

      </section>

      {/* MODALES */}

      {dialogo && (
        <dialog
          ref={modalRef}
          className="usuarios-modal"
          aria-labelledby="usuario-modal-titulo"
          aria-describedby="usuario-modal-descripcion"
          onCancel={evento => {
            evento.preventDefault();
            cerrarDialogo();
          }}
        >

          <header className="modal-title">
            <div>
              <p className="usuarios-eyebrow">
                GESTIÓN DE CUENTAS
              </p>

              <h2 id="usuario-modal-titulo">
                {tituloDialogo}
              </h2>

              <p id="usuario-modal-descripcion">
                {esFormulario
                  ? 'Completa los datos y permisos de la cuenta.'
                  : 'Verifica la cuenta antes de confirmar.'}
              </p>
            </div>

            <Button
              type="button"
              className="btn-close-modal"
              onClick={cerrarDialogo}
              disabled={guardando}
              aria-label="Cerrar ventana"
            >
              ×
            </Button>
          </header>

          {esFormulario ? (
            <form
              className="user-form"
              onSubmit={guardar}
            >

              <fieldset
                className="usuarios-fieldset"
                disabled={guardando}
              >

                <div className="form-grid">

                  <div className="usuarios-field">
                    <label htmlFor="usuario-nombre">
                      Nombre *
                    </label>

                    <Input
                      id="usuario-nombre"
                      value={form.nombre}
                      onChange={evento =>
                        cambiarCampo(
                          'nombre',
                          evento.target.value
                        )
                      }
                      placeholder="Ej. Carlos"
                      maxLength={100}
                      data-foco-inicial
                      required
                    />
                  </div>

                  <div className="usuarios-field">
                    <label htmlFor="usuario-apellido">
                      Apellido *
                    </label>

                    <Input
                      id="usuario-apellido"
                      value={form.apellido}
                      onChange={evento =>
                        cambiarCampo(
                          'apellido',
                          evento.target.value
                        )
                      }
                      placeholder="Ej. García"
                      maxLength={100}
                      required
                    />
                  </div>

                </div>

                <div className="usuarios-field">
                  <label htmlFor="usuario-correo">
                    Correo electrónico *
                  </label>

                  <Input
                    id="usuario-correo"
                    type="email"
                    value={form.correo}
                    onChange={evento =>
                      cambiarCampo(
                        'correo',
                        evento.target.value
                      )
                    }
                    placeholder="usuario@pizzeria.com"
                    autoComplete="off"
                    maxLength={150}
                    required
                  />

                  <small>
                    Se utilizará para iniciar sesión.
                  </small>
                </div>

                <div className="usuarios-field">

                  <label htmlFor="usuario-password">
                    {dialogo === 'editar'
                      ? 'Nueva contraseña (opcional)'
                      : 'Contraseña inicial *'}
                  </label>

                  <div className="usuarios-password">

                    <Input
                      id="usuario-password"
                      type={
                        mostrarPassword
                          ? 'text'
                          : 'password'
                      }
                      value={form.password}
                      onChange={evento =>
                        cambiarCampo(
                          'password',
                          evento.target.value
                        )
                      }
                      autoComplete="new-password"
                      placeholder="Mínimo 8 caracteres"
                      minLength={8}
                      maxLength={128}
                      required={dialogo === 'nuevo'}
                      aria-describedby="usuario-password-ayuda"
                    />

                    <Button
                      type="button"
                      className="usuarios-password-toggle"
                      onClick={() =>
                        setMostrarPassword(
                          anterior => !anterior
                        )
                      }
                      aria-controls="usuario-password"
                      aria-label={
                        mostrarPassword
                          ? 'Ocultar contraseña'
                          : 'Mostrar contraseña'
                      }
                    >
                      {mostrarPassword
                        ? 'Ocultar'
                        : 'Mostrar'}
                    </Button>

                  </div>

                  <small id="usuario-password-ayuda">
                    {dialogo === 'editar'
                      ? 'Deja este campo vacío para conservar la contraseña actual.'
                      : 'Utiliza al menos 8 caracteres y una contraseña difícil de adivinar.'}
                  </small>

                </div>

                <div className="usuarios-field">

                  <label htmlFor="usuario-rol">
                    Rol del usuario *
                  </label>

                  <select
                    id="usuario-rol"
                    value={form.rol}
                    onChange={evento =>
                      cambiarCampo(
                        'rol',
                        evento.target.value
                      )
                    }
                    disabled={protegerRol}
                    required
                  >
                    {Object.entries(ROLE_NAMES).map(
                      ([valor, nombre]) => (
                        <option
                          key={valor}
                          value={valor}
                        >
                          {nombre}
                        </option>
                      )
                    )}
                  </select>

                  <small>
                    {DESCRIPCION_ROLES[form.rol]}
                  </small>

                </div>

                <div className="usuarios-active-panel">

                  <label className="user-active">

                    <Input
                      type="checkbox"
                      checked={form.estado}
                      onChange={evento =>
                        cambiarCampo(
                          'estado',
                          evento.target.checked
                        )
                      }
                      disabled={protegerRol}
                    />

                    <div>
                      <strong>Cuenta activa</strong>

                      <small>
                        Permite el acceso al sistema.
                      </small>
                    </div>

                  </label>

                </div>

                {protegerRol && (
                  <div className="usuarios-warning">
                    Esta cuenta está protegida.
                    No puedes modificar su rol
                    ni desactivarla.
                  </div>
                )}

                <small className="usuarios-help">
                  * Campos obligatorios.
                </small>

              </fieldset>

              {errorFormulario && (
                <ErrorMessage className="form-alert" role="alert">
                  {errorFormulario}
                </ErrorMessage>
              )}

              <footer className="form-actions">

                <Button
                  type="button"
                  className="btn-secondary"
                  onClick={cerrarDialogo}
                  disabled={guardando}
                >
                  Cancelar
                </Button>

                <Button
                  type="submit"
                  className="btn-primary"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Guardando...'
                    : dialogo === 'editar'
                      ? 'Guardar cambios'
                      : 'Registrar usuario'}
                </Button>

              </footer>
            </form>

          ) : (
            <div className="usuarios-confirmacion">

              <div
                className={`usuarios-confirm-icon ${dialogo}`}
                aria-hidden="true"
              >
                {dialogo === 'activar' ? '✓' : '!'}
              </div>

              <h3>
                {dialogo === 'eliminar'
                  ? '¿Eliminar este usuario?'
                  : dialogo === 'desactivar'
                    ? '¿Desactivar esta cuenta?'
                    : '¿Activar esta cuenta?'}
              </h3>

              <p className="usuarios-confirm-description">
                {dialogo === 'eliminar'
                  ? 'Esta operación elimina la cuenta y no se puede deshacer desde esta pantalla. Si solo necesitas restringir el acceso, utiliza Desactivar.'
                  : dialogo === 'desactivar'
                    ? 'La cuenta dejará de tener acceso al sistema, pero conservará su registro.'
                    : 'La cuenta volverá a tener acceso al sistema según su rol.'}
              </p>

              <div className="usuarios-confirm-detail">

                <div>
                  <span>Usuario</span>

                  <strong>
                    {seleccionado.nombre}{' '}
                    {seleccionado.apellido}
                  </strong>
                </div>

                <div>
                  <span>Correo</span>

                  <strong>
                    {seleccionado.correo}
                  </strong>
                </div>

                <div>
                  <span>Rol</span>

                  <strong>
                    {ROLE_NAMES[seleccionado.rol] ||
                      seleccionado.rol}
                  </strong>
                </div>

              </div>

              {errorFormulario && (
                <ErrorMessage className="form-alert" role="alert">
                  {errorFormulario}
                </ErrorMessage>
              )}

              <footer className="form-actions">

                <Button
                  type="button"
                  className="btn-secondary"
                  onClick={cerrarDialogo}
                  disabled={guardando}
                  data-foco-inicial
                >
                  Cancelar
                </Button>

                <Button
                  type="button"
                  className={
                    dialogo === 'eliminar'
                      ? 'btn-danger'
                      : 'btn-primary'
                  }
                  onClick={confirmarOperacion}
                  disabled={guardando}
                >
                  {guardando
                    ? 'Procesando...'
                    : dialogo === 'eliminar'
                      ? 'Eliminar usuario'
                      : dialogo === 'desactivar'
                        ? 'Desactivar cuenta'
                        : 'Activar cuenta'}
                </Button>

              </footer>

            </div>
          )}

        </dialog>
      )}

      {/* AYUDA Y DOCUMENTACIÓN */}

      <details className="usuarios-documentacion">

        <summary>
          Consultar información sobre roles y permisos
        </summary>

        <div>

          {Object.entries(ROLE_NAMES).map(
            ([rol, nombre]) => (
              <p key={rol}>
                <strong>{nombre}:</strong>
                {' '}{DESCRIPCION_ROLES[rol]}
              </p>
            )
          )}

          <p>
            <strong>Desactivar:</strong> restringe
            el acceso conservando el usuario registrado.
          </p>

          <p>
            <strong>Eliminar:</strong> elimina la cuenta
            si el servidor permite la operación.
          </p>

          <p>
            <strong>Protección:</strong> no puedes
            desactivar tu propia cuenta ni dejar
            el sistema sin administradores activos.
          </p>

        </div>

      </details>

      <footer className="usuarios-footer">
        FOCARELA · Administración de usuarios y permisos
      </footer>

    </main>
  );
}

export default Usuarios;
