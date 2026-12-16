import { useAvisoResultado } from '../../context/NotificacionesContext';
import React, {
  useCallback,
  useEffect,
  useRef,
  useState
} from 'react';

import './WebAdmin.css';

import UiButton from '../../components/ui/Button';
import UiInput from '../../components/ui/Input';
import StatusBadge from '../../components/ui/StatusBadge';
import Loader from '../../components/ui/Loader';
import ErrorMessage from '../../components/ui/ErrorMessage';

import {
  listarProductosAdmin,
  crearProducto,
  actualizarProducto,
  eliminarProducto
} from '../../services/api/producto/apiproducto';

import {
  listarCategorias,
  crearCategoria
} from '../../services/api/categoriap/apicategoriap';

const IMAGEN_FALLBACK = '/focarela.jpg';

const FORMULARIO_INICIAL = {
  nombre: '',
  categoria: '',
  precio: '',
  descripcion: '',
  imagen: '',
  estado: true
};

const CATEGORIA_INICIAL = {
  nombre: '',
  descripcion: ''
};

const PRODUCTOS_POR_PAGINA = 9;

const normalizar = valor =>
  String(valor ?? '')
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

const mismoId = (a, b) =>
  a != null &&
  b != null &&
  String(a) === String(b);

const estaActivo = estado =>
  estado === true ||
  estado === 1 ||
  ['true', '1', 'activo'].includes(normalizar(estado));

const soles = valor =>
  valor != null && Number.isFinite(Number(valor))
    ? `S/ ${Number(valor).toFixed(2)}`
    : 'Precio no disponible';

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
  const estado = error?.response?.status;

  if (estado === 401) {
    return 'Tu sesión ha expirado. Inicia sesión nuevamente.';
  }

  if (estado === 403) {
    return 'No tienes permisos para realizar esta operación.';
  }

  if (estado === 409) {
    return 'El registro ya existe o está relacionado con otros datos.';
  }

  if (estado === 413) {
    return 'La imagen supera el tamaño permitido por el servidor.';
  }

  if (error?.request && !error?.response) {
    return 'No se pudo conectar con el servidor.';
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

// IMAGEN CON CONTROL DE ERRORES

function ImagenProducto({ imagen, nombre, className }) {
  const [origen, setOrigen] = useState(
    imagen || IMAGEN_FALLBACK
  );

  const [sinImagen, setSinImagen] = useState(false);

  useEffect(() => {
    setOrigen(imagen || IMAGEN_FALLBACK);
    setSinImagen(false);
  }, [imagen]);

  if (sinImagen) {
    return (
      <div className={`catalog-no-image ${className || ''}`}>
        Imagen no disponible
      </div>
    );
  }

  return (
    <img
      className={className}
      src={origen}
      alt={nombre}
      loading="lazy"
      onError={() => {
        if (origen !== IMAGEN_FALLBACK) {
          setOrigen(IMAGEN_FALLBACK);
        } else {
          setSinImagen(true);
        }
      }}
    />
  );
}

// COMPONENTE PRINCIPAL

function WebAdmin() {
  const [productos, setProductos] = useState([]);
  const [categorias, setCategorias] = useState([]);

  const [cargando, setCargando] = useState(true);
  const [guardando, setGuardando] = useState(false);
  const [leyendoImagen, setLeyendoImagen] = useState(false);

  const [ultimaActualizacion, setUltimaActualizacion] =
    useState(null);

  const [errorCarga, setErrorCarga] = useState('');
  const [errorFormulario, setErrorFormulario] = useState('');
  const [errorImagen, setErrorImagen] = useState('');

  const [aviso, setAviso] = useAvisoResultado();

  // Filtros y paginación

  const [busqueda, setBusqueda] = useState('');
  const [filtroCategoria, setFiltroCategoria] =
    useState('todas');

  const [filtroEstado, setFiltroEstado] =
    useState('todos');

  const [pagina, setPagina] = useState(1);

  // Formularios

  const [dialogo, setDialogo] = useState('');
  const [productoSeleccionado, setProductoSeleccionado] =
    useState(null);

  const [form, setForm] = useState({
    ...FORMULARIO_INICIAL
  });

  const [formCategoria, setFormCategoria] = useState({
    ...CATEGORIA_INICIAL
  });

  const bloqueoCarga = useRef(false);
  const bloqueoOperacion = useRef(false);

  const lectorRef = useRef(null);
  const modalRef = useRef(null);

  const ocupado = cargando || guardando;

  const datosDisponibles =
    ultimaActualizacion !== null;

  const operacionesBloqueadas =
    ocupado || Boolean(errorCarga) || !datosDisponibles;

  // CARGAR PRODUCTOS Y CATEGORÍAS

  const cargar = useCallback(async () => {
    if (bloqueoCarga.current) return;

    bloqueoCarga.current = true;

    setCargando(true);
    setErrorCarga('');

    try {
      const [respuestaProductos, respuestaCategorias] =
        await Promise.all([
          listarProductosAdmin(),
          listarCategorias()
        ]);

      const listaProductos =
        validarLista(respuestaProductos);

      const listaCategorias =
        validarLista(respuestaCategorias);

      setProductos(
        listaProductos
          .map(producto => ({
            ...producto,
            estado: estaActivo(producto.estado)
          }))
          .sort((a, b) =>
            String(a.nombre || '').localeCompare(
              String(b.nombre || ''),
              'es'
            )
          )
      );

      setCategorias(
        [...listaCategorias].sort((a, b) =>
          String(a.nombre || '').localeCompare(
            String(b.nombre || ''),
            'es'
          )
        )
      );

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

  useEffect(() => {
    return () => {
      const lector = lectorRef.current;

      lectorRef.current = null;

      if (lector?.readyState === FileReader.LOADING) {
        lector.abort();
      }
    };
  }, []);

  // INDICADORES

  const publicados = productos.filter(
    producto => producto.estado
  ).length;

  const ocultos = productos.length - publicados;

  const indicadores = [
    {
      titulo: 'Total de productos',
      valor: productos.length,
      icono: '▦',
      clase: 'naranja'
    },
    {
      titulo: 'Productos disponibles',
      valor: publicados,
      icono: '✓',
      clase: 'verde'
    },
    {
      titulo: 'Productos ocultos',
      valor: ocultos,
      icono: '−',
      clase: 'gris'
    },
    {
      titulo: 'Categorías registradas',
      valor: categorias.length,
      icono: '▤',
      clase: 'amarillo'
    }
  ];

  // OBTENER NOMBRE DE CATEGORÍA

  const nombreCategoria = producto =>
    categorias.find(categoria =>
      mismoId(
        categoria.idCategoria,
        producto.idCategoria
      )
    )?.nombre ||
    producto.categoriaNombre ||
    'Sin categoría';

  // BÚSQUEDA Y FILTROS

  const filtrados = productos.filter(producto => {
    const coincideTexto = [
      producto.nombre,
      producto.descripcion,
      nombreCategoria(producto)
    ].some(valor =>
      normalizar(valor).includes(normalizar(busqueda))
    );

    const coincideCategoria =
      filtroCategoria === 'todas' ||
      mismoId(
        producto.idCategoria,
        filtroCategoria
      );

    const coincideEstado =
      filtroEstado === 'todos' ||
      (
        filtroEstado === 'publicados'
          ? producto.estado
          : !producto.estado
      );

    return (
      coincideTexto &&
      coincideCategoria &&
      coincideEstado
    );
  });

  const totalPaginas = Math.max(
    1,
    Math.ceil(
      filtrados.length / PRODUCTOS_POR_PAGINA
    )
  );

  const paginaActual = Math.min(
    pagina,
    totalPaginas
  );

  const inicio =
    (paginaActual - 1) * PRODUCTOS_POR_PAGINA;

  const productosVisibles = filtrados.slice(
    inicio,
    inicio + PRODUCTOS_POR_PAGINA
  );

  const limpiarFiltros = () => {
    setBusqueda('');
    setFiltroCategoria('todas');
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

  function cancelarLecturaImagen() {
    const lector = lectorRef.current;

    lectorRef.current = null;

    if (lector?.readyState === FileReader.LOADING) {
      lector.abort();
    }

    setLeyendoImagen(false);
  }

  function limpiarDialogo() {
    cancelarLecturaImagen();

    setDialogo('');
    setProductoSeleccionado(null);
    setForm({ ...FORMULARIO_INICIAL });
    setFormCategoria({ ...CATEGORIA_INICIAL });
    setErrorFormulario('');
    setErrorImagen('');
  }

  function cerrarDialogo() {
    if (bloqueoOperacion.current) return;

    limpiarDialogo();
  }

  function abrirNuevo() {
    if (
      operacionesBloqueadas ||
      categorias.length === 0
    ) {
      return;
    }

    setProductoSeleccionado(null);
    setForm({ ...FORMULARIO_INICIAL });

    setErrorFormulario('');
    setErrorImagen('');
    setAviso('');
    setDialogo('nuevo');
  }

  function abrirEdicion(producto) {
    if (operacionesBloqueadas) return;

    setProductoSeleccionado(producto);

    setForm({
      nombre: producto.nombre || '',
      categoria: String(producto.idCategoria ?? ''),
      precio: String(producto.precio ?? ''),
      descripcion: producto.descripcion || '',
      imagen: producto.imagen || '',
      estado: producto.estado
    });

    setErrorFormulario('');
    setErrorImagen('');
    setAviso('');
    setDialogo('editar');
  }

  function abrirCategoria() {
    if (operacionesBloqueadas) return;

    setFormCategoria({ ...CATEGORIA_INICIAL });
    setErrorFormulario('');
    setAviso('');
    setDialogo('categoria');
  }

  function abrirConfirmacion(producto, accion) {
    if (operacionesBloqueadas) return;

    setProductoSeleccionado(producto);
    setErrorFormulario('');
    setAviso('');
    setDialogo(accion);
  }

  // MODAL ACCESIBLE

  useEffect(() => {
    if (!dialogo) return;

    const modal = modalRef.current;
    const elementoAnterior = document.activeElement;

    if (!modal) return;

    modal.showModal();

    modal.querySelector('[data-foco-inicial]')?.focus();

    return () => {
      if (modal.open) {
        modal.close();
      }

      if (elementoAnterior?.isConnected) {
        elementoAnterior.focus();
      }
    };
  }, [dialogo]);

  // CARGAR IMAGEN

  function seleccionarImagen(evento) {
    if (bloqueoOperacion.current) return;

    const archivo = evento.target.files?.[0];

    if (!archivo) return;

    cancelarLecturaImagen();

    setErrorImagen('');

    const formatosPermitidos = [
      'image/jpeg',
      'image/png',
      'image/webp'
    ];

    if (!formatosPermitidos.includes(archivo.type)) {
      setErrorImagen(
        'Selecciona una imagen JPG, PNG o WEBP.'
      );

      evento.target.value = '';
      return;
    }

    if (archivo.size > 5 * 1024 * 1024) {
      setErrorImagen(
        'La imagen no debe superar los 5 MB.'
      );

      evento.target.value = '';
      return;
    }

    if (archivo.size === 0) {
      setErrorImagen('El archivo seleccionado está vacío.');
      evento.target.value = '';
      return;
    }

    const lector = new FileReader();

    lectorRef.current = lector;

    setLeyendoImagen(true);

    lector.onload = () => {
      if (lectorRef.current !== lector) return;

      setForm(anterior => ({
        ...anterior,
        imagen: String(lector.result)
      }));

      setErrorImagen('');
      setLeyendoImagen(false);
      lectorRef.current = null;
    };

    lector.onerror = () => {
      if (lectorRef.current !== lector) return;

      setErrorImagen(
        'No se pudo leer la imagen. Selecciona otro archivo.'
      );

      setLeyendoImagen(false);
      lectorRef.current = null;
    };

    lector.readAsDataURL(archivo);
  }

  // VALIDAR PRODUCTO

  function validarProducto() {
    const nombre = form.nombre.trim();
    const precio = Number(form.precio);

    if (!nombre) {
      return 'Ingresa el nombre del producto.';
    }

    if (nombre.length > 100) {
      return 'El nombre no debe superar los 100 caracteres.';
    }

    const categoriaExiste = categorias.some(
      categoria =>
        mismoId(
          categoria.idCategoria,
          form.categoria
        )
    );

    if (!categoriaExiste) {
      return 'Selecciona una categoría válida.';
    }

    if (!Number.isFinite(precio) || precio <= 0) {
      return 'Ingresa un precio mayor a S/ 0.00.';
    }

    if (!/^\d+(\.\d{1,2})?$/.test(form.precio)) {
      return 'El precio debe tener como máximo dos decimales.';
    }

    if (form.descripcion.length > 1000) {
      return 'La descripción no debe superar los 1000 caracteres.';
    }

    if (!form.imagen) {
      return 'Selecciona una imagen para el producto.';
    }

    const duplicado = productos.some(producto =>
      normalizar(producto.nombre) === normalizar(nombre) &&
      mismoId(
        producto.idCategoria,
        form.categoria
      ) &&
      !mismoId(
        producto.idProducto,
        productoSeleccionado?.idProducto
      )
    );

    if (duplicado) {
      return 'Ya existe un producto con ese nombre en la categoría seleccionada.';
    }

    return '';
  }

  // GUARDAR PRODUCTO

  async function guardarProducto(evento) {
    evento.preventDefault();

    if (
      bloqueoOperacion.current ||
      bloqueoCarga.current ||
      lectorRef.current ||
      leyendoImagen ||
      errorCarga
    ) {
      return;
    }

    setErrorFormulario('');

    const error = validarProducto();

    if (error) {
      setErrorFormulario(error);
      return;
    }

    bloqueoOperacion.current = true;
    setGuardando(true);

    try {
      const esEdicion = dialogo === 'editar';

      const categoria = categorias.find(item =>
        mismoId(
          item.idCategoria,
          form.categoria
        )
      );

      const payload = {
        idCategoria: categoria.idCategoria,
        nombre: form.nombre.trim(),
        descripcion: form.descripcion.trim(),
        precio: Math.round(Number(form.precio) * 100) / 100,
        imagen: form.imagen,
        estado: form.estado
      };

      const respuesta = esEdicion
        ? await actualizarProducto(
            productoSeleccionado.idProducto,
            payload
          )
        : await crearProducto(payload);

      const resultado = validarRespuesta(respuesta);

      if (resultado?.idProducto == null) {
        throw new Error(
          'El servidor no confirmó el producto. Actualiza el catálogo antes de repetir la operación.'
        );
      }

      limpiarDialogo();
      limpiarFiltros();

      setAviso(
        esEdicion
          ? 'Producto actualizado correctamente.'
          : payload.estado
            ? 'Producto registrado y publicado correctamente.'
            : 'Producto registrado como oculto.'
      );

      await cargar();

    } catch (error) {
      setErrorFormulario(mensajeError(error));

    } finally {
      bloqueoOperacion.current = false;
      setGuardando(false);
    }
  }

  // GUARDAR CATEGORÍA

  async function guardarCategoria(evento) {
    evento.preventDefault();

    if (
      bloqueoOperacion.current ||
      bloqueoCarga.current ||
      errorCarga
    ) {
      return;
    }

    setErrorFormulario('');

    const nombre = formCategoria.nombre.trim();

    if (!nombre) {
      setErrorFormulario(
        'Ingresa el nombre de la categoría.'
      );

      return;
    }

    const existe = categorias.some(
      categoria =>
        normalizar(categoria.nombre) === normalizar(nombre)
    );

    if (existe) {
      setErrorFormulario(
        'Ya existe una categoría con ese nombre.'
      );

      return;
    }

    bloqueoOperacion.current = true;
    setGuardando(true);

    try {
      const respuesta = await crearCategoria({
        nombre,
        descripcion: formCategoria.descripcion.trim()
      });

      const resultado = validarRespuesta(respuesta);

      if (resultado?.idCategoria == null) {
        throw new Error(
          'El servidor no confirmó la categoría. Actualiza los datos antes de repetir la operación.'
        );
      }

      limpiarDialogo();

      setAviso(
        `Categoría "${nombre}" creada correctamente.`
      );

      await cargar();

    } catch (error) {
      setErrorFormulario(mensajeError(error));

    } finally {
      bloqueoOperacion.current = false;
      setGuardando(false);
    }
  }

  // PUBLICAR, OCULTAR O RETIRAR PRODUCTO

  async function confirmarOperacion() {
    if (
      !productoSeleccionado ||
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
      const producto = productoSeleccionado;

      if (dialogo === 'eliminar') {
        validarRespuesta(
          await eliminarProducto(producto.idProducto)
        );

        setAviso(
          'La baja del producto fue procesada correctamente.'
        );

      } else {
        const publicar = dialogo === 'publicar';

        const respuesta = await actualizarProducto(
          producto.idProducto,
          {
            idCategoria: producto.idCategoria,
            nombre: producto.nombre,
            descripcion: producto.descripcion || '',
            precio: producto.precio,
            imagen: producto.imagen || '',
            estado: publicar
          }
        );

        const resultado = validarRespuesta(respuesta);

        if (resultado?.idProducto == null) {
          throw new Error(
            'No se pudo confirmar el cambio de disponibilidad.'
          );
        }

        setAviso(
          publicar
            ? 'Producto publicado en el catálogo.'
            : 'Producto ocultado del catálogo.'
        );
      }

      limpiarDialogo();

      await cargar();

    } catch (error) {
      setErrorFormulario(mensajeError(error));

    } finally {
      bloqueoOperacion.current = false;
      setGuardando(false);
    }
  }

  const esFormularioProducto =
    dialogo === 'nuevo' || dialogo === 'editar';

  const tituloDialogo = {
    nuevo: 'Nuevo producto',
    editar: 'Editar producto',
    categoria: 'Nueva categoría',
    publicar: 'Publicar producto',
    ocultar: 'Ocultar producto',
    eliminar: 'Dar de baja producto'
  }[dialogo];

  return (
    <main className="catalog-page">

      {/* ENCABEZADO */}

      <header className="catalog-heading">
        <div>
          <p className="catalog-eyebrow">
            ADMINISTRACIÓN · CATÁLOGO
          </p>

          <h1>Catálogo de productos</h1>

          <p>
            Administra los productos, precios y categorías
            de la tienda FOCARELA.
          </p>
        </div>

        <div className="catalog-heading-actions">

          <UiButton
            type="button"
            className="catalog-button secondary"
            onClick={cargar}
            disabled={ocupado}
          >
            <span aria-hidden="true">↻</span>

            {cargando
              ? 'Actualizando...'
              : 'Actualizar'}
          </UiButton>

          <UiButton
            type="button"
            className="catalog-button primary"
            onClick={abrirNuevo}
            disabled={
              operacionesBloqueadas ||
              categorias.length === 0
            }
          >
            + Nuevo producto
          </UiButton>

        </div>
      </header>

      {/* MENSAJES DEL SISTEMA */}

      {errorCarga && (
        <div className="catalog-alert error" role="alert">
          <div>
            <strong>No se pudo actualizar el catálogo</strong>

            <p>{errorCarga}</p>

            {datosDisponibles && (
              <p>
                Se muestran los últimos datos disponibles.
                Las modificaciones están deshabilitadas.
              </p>
            )}
          </div>

          <UiButton
            type="button"
            className="catalog-button secondary"
            onClick={cargar}
            disabled={ocupado}
          >
            Reintentar
          </UiButton>
        </div>
      )}

      {aviso && (
        <div className="catalog-alert success" role="status">
          <div>
            <strong>Operación completada</strong>
            <p>{aviso}</p>
          </div>

          <UiButton
            type="button"
            className="catalog-close"
            aria-label="Cerrar mensaje"
            onClick={() => setAviso('')}
          >
            ×
          </UiButton>
        </div>
      )}

      {/* INDICADORES */}

      <section
        className="catalog-summary"
        aria-label="Resumen del catálogo"
        aria-busy={cargando}
      >
        {indicadores.map(indicador => (
          <article key={indicador.titulo}>

            <span
              className={`catalog-summary-icon ${indicador.clase}`}
              aria-hidden="true"
            >
              {indicador.icono}
            </span>

            <div>
              <span>{indicador.titulo}</span>

              <strong>
                {datosDisponibles
                  ? indicador.valor
                  : '—'}
              </strong>
            </div>

          </article>
        ))}
      </section>

      {/* AYUDA CUANDO NO HAY CATEGORÍAS */}

      {datosDisponibles &&
        !cargando &&
        !errorCarga &&
        categorias.length === 0 && (
          <div className="catalog-alert warning">
            <div>
              <strong>Primero crea una categoría</strong>

              <p>
                Necesitas al menos una categoría para
                registrar productos.
              </p>
            </div>

            <UiButton
              type="button"
              className="catalog-button primary"
              onClick={abrirCategoria}
            >
              Crear categoría
            </UiButton>
          </div>
        )}

      {/* PANEL DE PRODUCTOS */}

      <section className="catalog-panel">

        <header className="catalog-panel-heading">
          <div>
            <h2>Productos registrados</h2>

            <p>
              Consulta y administra la disponibilidad
              de los productos.
            </p>
          </div>

          <UiButton
            type="button"
            className="catalog-button secondary"
            onClick={abrirCategoria}
            disabled={operacionesBloqueadas}
          >
            + Nueva categoría
          </UiButton>
        </header>

        <div className="catalog-update" role="status">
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
            ? 'Consultando catálogo...'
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
        </div>

        {/* FILTROS */}

        <div className="catalog-toolbar">

          <div className="catalog-field">
            <label htmlFor="catalog-busqueda">
              Buscar producto
            </label>

            <UiInput
              id="catalog-busqueda"
              type="search"
              value={busqueda}
              placeholder="Nombre o descripción..."
              onChange={evento => {
                setBusqueda(evento.target.value);
                setPagina(1);
              }}
            />
          </div>

          <div className="catalog-field">
            <label htmlFor="catalog-categoria">
              Categoría
            </label>

            <select
              id="catalog-categoria"
              value={filtroCategoria}
              onChange={evento => {
                setFiltroCategoria(evento.target.value);
                setPagina(1);
              }}
            >
              <option value="todas">
                Todas las categorías
              </option>

              {categorias.map(categoria => (
                <option
                  key={categoria.idCategoria}
                  value={categoria.idCategoria}
                >
                  {categoria.nombre}
                </option>
              ))}
            </select>
          </div>

          <div className="catalog-field">
            <label htmlFor="catalog-estado">
              Disponibilidad
            </label>

            <select
              id="catalog-estado"
              value={filtroEstado}
              onChange={evento => {
                setFiltroEstado(evento.target.value);
                setPagina(1);
              }}
            >
              <option value="todos">
                Todos los estados
              </option>

              <option value="publicados">
                Disponibles
              </option>

              <option value="ocultos">
                Ocultos
              </option>
            </select>
          </div>

          <UiButton
            type="button"
            className="catalog-button secondary"
            onClick={limpiarFiltros}
            disabled={
              !busqueda &&
              filtroCategoria === 'todas' &&
              filtroEstado === 'todos'
            }
          >
            Limpiar filtros
          </UiButton>

        </div>

        {/* LISTADO DE PRODUCTOS */}

        {cargando ? (
          <Loader as="div" className="catalog-empty" role="status">
            <span
              className="catalog-spinner"
              aria-hidden="true"
            />

            <strong>Cargando catálogo...</strong>

            <p>
              Consultando productos y categorías.
            </p>
          </Loader>

        ) : errorCarga && !datosDisponibles ? (
          <div className="catalog-empty">
            <strong>Catálogo no disponible</strong>

            <p>
              Verifica tu conexión y vuelve a intentarlo.
            </p>

            <UiButton
              type="button"
              className="catalog-button secondary"
              onClick={cargar}
            >
              Reintentar
            </UiButton>
          </div>

        ) : filtrados.length === 0 ? (
          <div className="catalog-empty">

            <span
              className="catalog-empty-icon"
              aria-hidden="true"
            >
              ▦
            </span>

            <strong>
              {productos.length
                ? 'No se encontraron productos'
                : 'Tu catálogo está vacío'}
            </strong>

            <p>
              {productos.length
                ? 'Prueba otra búsqueda o cambia los filtros.'
                : 'Registra los productos que ofrecerás a tus clientes.'}
            </p>

            <UiButton
              type="button"
              className="catalog-button primary"
              onClick={
                productos.length
                  ? limpiarFiltros
                  : categorias.length
                    ? abrirNuevo
                    : abrirCategoria
              }
              disabled={Boolean(errorCarga)}
            >
              {productos.length
                ? 'Limpiar filtros'
                : categorias.length
                  ? 'Crear primer producto'
                  : 'Crear primera categoría'}
            </UiButton>

          </div>

        ) : (
          <div className="catalog-grid">

            {productosVisibles.map(producto => (
              <article
                className={`product-card ${
                  !producto.estado ? 'is-hidden' : ''
                }`}
                key={producto.idProducto}
              >

                <div className="product-image-wrap">

                  <ImagenProducto
                    imagen={producto.imagen}
                    nombre={producto.nombre}
                  />

                  <StatusBadge
                    className={`product-state ${
                      producto.estado
                        ? 'available'
                        : 'hidden'
                    }`}
                  >
                    <i aria-hidden="true" />

                    {producto.estado
                      ? 'Disponible'
                      : 'Oculto'}
                  </StatusBadge>

                </div>

                <div className="product-card-body">

                  <div className="product-card-meta">

                    <span>
                      {nombreCategoria(producto)}
                    </span>

                    <strong>
                      {soles(producto.precio)}
                    </strong>

                  </div>

                  <h3>{producto.nombre}</h3>

                  <p>
                    {producto.descripcion ||
                      'Sin descripción registrada.'}
                  </p>

                  <footer className="product-actions">

                    <UiButton
                      type="button"
                      className="product-edit"
                      onClick={() =>
                        abrirEdicion(producto)
                      }
                      disabled={operacionesBloqueadas}
                      aria-label={`Editar ${producto.nombre}`}
                    >
                      Editar
                    </UiButton>

                    <UiButton
                      type="button"
                      className={`product-publish ${
                        producto.estado
                          ? 'ocultar'
                          : 'publicar'
                      }`}
                      disabled={operacionesBloqueadas}
                      onClick={() =>
                        abrirConfirmacion(
                          producto,
                          producto.estado
                            ? 'ocultar'
                            : 'publicar'
                        )
                      }
                      aria-label={`${
                        producto.estado
                          ? 'Ocultar'
                          : 'Publicar'
                      } ${producto.nombre}`}
                    >
                      {producto.estado
                        ? 'Ocultar'
                        : 'Publicar'}
                    </UiButton>

                    <UiButton
                      type="button"
                      className="product-remove"
                      onClick={() =>
                        abrirConfirmacion(
                          producto,
                          'eliminar'
                        )
                      }
                      disabled={operacionesBloqueadas}
                      aria-label={`Dar de baja ${producto.nombre}`}
                    >
                      Dar de baja
                    </UiButton>

                  </footer>

                </div>

              </article>
            ))}

          </div>
        )}

        {/* PAGINACIÓN */}

        <footer className="catalog-panel-footer">

          <span aria-live="polite">
            {filtrados.length > 0
              ? `Mostrando ${inicio + 1}–${Math.min(
                  inicio + PRODUCTOS_POR_PAGINA,
                  filtrados.length
                )} de ${filtrados.length} productos`
              : '0 productos encontrados'}
          </span>

          {filtrados.length > 0 && (
            <div className="catalog-pagination">

              <UiButton
                type="button"
                onClick={() =>
                  setPagina(paginaActual - 1)
                }
                disabled={paginaActual <= 1}
                aria-label="Página anterior"
              >
                ‹
              </UiButton>

              <span>
                Página {paginaActual} de {totalPaginas}
              </span>

              <UiButton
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
              </UiButton>

            </div>
          )}

        </footer>

      </section>

      {/* MODALES */}

      {dialogo && (
        <dialog
          ref={modalRef}
          className="catalog-dialog"
          aria-labelledby="catalog-dialog-title"
          onCancel={evento => {
            evento.preventDefault();
            cerrarDialogo();
          }}
        >

          <header>
            <div>
              <p className="catalog-eyebrow">
                GESTIÓN DEL CATÁLOGO
              </p>

              <h2 id="catalog-dialog-title">
                {tituloDialogo}
              </h2>

              <p>
                {esFormularioProducto
                  ? 'Completa la información del producto.'
                  : dialogo === 'categoria'
                    ? 'Organiza los productos de tu tienda.'
                    : 'Revisa la información antes de confirmar.'}
              </p>
            </div>

            <UiButton
              type="button"
              className="catalog-close"
              aria-label="Cerrar ventana"
              onClick={cerrarDialogo}
              disabled={guardando}
            >
              ×
            </UiButton>
          </header>

          {/* FORMULARIO DE PRODUCTO */}

          {esFormularioProducto ? (
            <form onSubmit={guardarProducto}>

              <fieldset
                className="catalog-fieldset"
                disabled={guardando}
              >

                <div className="catalog-field">
                  <label htmlFor="producto-nombre">
                    Nombre del producto *
                  </label>

                  <UiInput
                    id="producto-nombre"
                    value={form.nombre}
                    onChange={evento =>
                      cambiarCampo(
                        'nombre',
                        evento.target.value
                      )
                    }
                    maxLength={100}
                    placeholder="Ej. Pizza cuatro quesos"
                    data-foco-inicial
                    required
                  />
                </div>

                <div className="catalog-form-grid">

                  <div className="catalog-field">
                    <label htmlFor="producto-categoria">
                      Categoría *
                    </label>

                    <select
                      id="producto-categoria"
                      value={form.categoria}
                      onChange={evento =>
                        cambiarCampo(
                          'categoria',
                          evento.target.value
                        )
                      }
                      required
                    >
                      <option value="">
                        Seleccionar categoría
                      </option>

                      {categorias.map(categoria => (
                        <option
                          key={categoria.idCategoria}
                          value={categoria.idCategoria}
                        >
                          {categoria.nombre}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="catalog-field">

                    <label htmlFor="producto-precio">
                      Precio *
                    </label>

                    <div className="catalog-money-input">
                      <span>S/</span>

                      <UiInput
                        id="producto-precio"
                        type="number"
                        min="0.01"
                        step="0.01"
                        inputMode="decimal"
                        value={form.precio}
                        onChange={evento =>
                          cambiarCampo(
                            'precio',
                            evento.target.value
                          )
                        }
                        placeholder="0.00"
                        required
                      />
                    </div>

                  </div>

                </div>

                <div className="catalog-field">

                  <label htmlFor="producto-descripcion">
                    Descripción
                  </label>

                  <textarea
                    id="producto-descripcion"
                    rows={3}
                    maxLength={1000}
                    value={form.descripcion}
                    onChange={evento =>
                      cambiarCampo(
                        'descripcion',
                        evento.target.value
                      )
                    }
                    placeholder="Ingredientes y detalles del producto"
                  />

                  <small className="catalog-counter">
                    {form.descripcion.length}/1000 caracteres
                  </small>

                </div>

                {/* IMAGEN */}

                <div className="catalog-field">

                  <span className="catalog-label">
                    Imagen del producto *
                  </span>

                  {form.imagen && (
                    <ImagenProducto
                      imagen={form.imagen}
                      nombre="Vista previa del producto"
                      className="catalog-preview"
                    />
                  )}

                  <label
                    className="catalog-upload"
                    htmlFor="producto-imagen"
                  >

                    <span
                      className="catalog-upload-icon"
                      aria-hidden="true"
                    >
                      ↑
                    </span>

                    <strong>
                      {leyendoImagen
                        ? 'Procesando imagen...'
                        : form.imagen
                          ? 'Cambiar imagen'
                          : 'Seleccionar imagen'}
                    </strong>

                    <small>
                      JPG, PNG o WEBP · Máximo 5 MB
                    </small>

                    <UiInput
                      id="producto-imagen"
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      onChange={seleccionarImagen}
                      disabled={leyendoImagen}
                    />

                  </label>

                  {errorImagen && (
                    <div
                      className="catalog-field-error"
                      role="alert"
                    >
                      {errorImagen}

                      {form.imagen && (
                        <p>
                          Se conserva la imagen anterior.
                        </p>
                      )}
                    </div>
                  )}

                </div>

                {/* DISPONIBILIDAD */}

                <label className="catalog-checkbox">

                  <UiInput
                    type="checkbox"
                    checked={form.estado}
                    onChange={evento =>
                      cambiarCampo(
                        'estado',
                        evento.target.checked
                      )
                    }
                  />

                  <span>
                    <strong>Disponible en tienda</strong>

                    <small>
                      {form.estado
                        ? 'El producto estará visible para los clientes.'
                        : 'El producto se guardará como oculto.'}
                    </small>
                  </span>

                </label>

                <small className="catalog-help">
                  * Campos obligatorios.
                </small>

              </fieldset>

              {errorFormulario && (
                <ErrorMessage
                  className="catalog-alert error"
                  role="alert"
                >
                  {errorFormulario}
                </ErrorMessage>
              )}

              <footer>

                <UiButton
                  type="button"
                  className="catalog-button secondary"
                  onClick={cerrarDialogo}
                  disabled={guardando}
                >
                  Cancelar
                </UiButton>

                <UiButton
                  type="submit"
                  className="catalog-button primary"
                  disabled={
                    guardando ||
                    leyendoImagen ||
                    categorias.length === 0
                  }
                >
                  {guardando
                    ? 'Guardando...'
                    : leyendoImagen
                      ? 'Procesando imagen...'
                      : dialogo === 'editar'
                        ? 'Guardar cambios'
                        : 'Registrar producto'}
                </UiButton>

              </footer>

            </form>

          ) : dialogo === 'categoria' ? (

            /* FORMULARIO DE CATEGORÍA */

            <form onSubmit={guardarCategoria}>

              <fieldset
                className="catalog-fieldset"
                disabled={guardando}
              >

                <div className="catalog-field">
                  <label htmlFor="categoria-nombre">
                    Nombre de la categoría *
                  </label>

                  <UiInput
                    id="categoria-nombre"
                    value={formCategoria.nombre}
                    maxLength={100}
                    placeholder="Ej. Pizzas especiales"
                    data-foco-inicial
                    onChange={evento => {
                      setFormCategoria(anterior => ({
                        ...anterior,
                        nombre: evento.target.value
                      }));

                      setErrorFormulario('');
                    }}
                    required
                  />
                </div>

                <div className="catalog-field">
                  <label htmlFor="categoria-descripcion">
                    Descripción
                  </label>

                  <textarea
                    id="categoria-descripcion"
                    rows={3}
                    maxLength={500}
                    value={formCategoria.descripcion}
                    placeholder="Descripción de la categoría"
                    onChange={evento =>
                      setFormCategoria(anterior => ({
                        ...anterior,
                        descripcion: evento.target.value
                      }))
                    }
                  />

                  <small className="catalog-counter">
                    {formCategoria.descripcion.length}/500
                    caracteres
                  </small>
                </div>

                <small className="catalog-help">
                  Las categorías permiten organizar
                  y encontrar fácilmente los productos.
                </small>

              </fieldset>

              {errorFormulario && (
                <ErrorMessage
                  className="catalog-alert error"
                  role="alert"
                >
                  {errorFormulario}
                </ErrorMessage>
              )}

              <footer>

                <UiButton
                  type="button"
                  className="catalog-button secondary"
                  onClick={cerrarDialogo}
                  disabled={guardando}
                >
                  Cancelar
                </UiButton>

                <UiButton
                  type="submit"
                  className="catalog-button primary"
                  disabled={guardando}
                >
                  {guardando
                    ? 'Creando...'
                    : 'Crear categoría'}
                </UiButton>

              </footer>

            </form>

          ) : (

            /* CONFIRMACIÓN DE OPERACIONES */

            <div className="catalog-confirmacion">

              <div
                className={`catalog-confirm-icon ${dialogo}`}
                aria-hidden="true"
              >
                {dialogo === 'publicar' ? '✓' : '!'}
              </div>

              <h3>
                ¿{tituloDialogo}?
              </h3>

              <p className="catalog-confirm-description">
                {dialogo === 'eliminar'
                  ? 'Esta operación ejecutará la baja mediante el servidor y podría eliminar el registro. Si solamente deseas que deje de aparecer en la tienda, utiliza Ocultar.'
                  : dialogo === 'ocultar'
                    ? 'El producto dejará de mostrarse en la tienda, pero conservará su registro.'
                    : 'El producto volverá a estar disponible en el catálogo de la tienda.'}
              </p>

              <div className="catalog-confirm-product">

                <ImagenProducto
                  imagen={productoSeleccionado.imagen}
                  nombre={productoSeleccionado.nombre}
                />

                <div>
                  <strong>
                    {productoSeleccionado.nombre}
                  </strong>

                  <span>
                    {nombreCategoria(
                      productoSeleccionado
                    )}
                  </span>

                  <strong className="catalog-confirm-price">
                    {soles(
                      productoSeleccionado.precio
                    )}
                  </strong>
                </div>

              </div>

              {errorFormulario && (
                <div
                  className="catalog-alert error"
                  role="alert"
                >
                  {errorFormulario}
                </div>
              )}

              <footer>

                <UiButton
                  type="button"
                  className="catalog-button secondary"
                  onClick={cerrarDialogo}
                  disabled={guardando}
                  data-foco-inicial
                >
                  Cancelar
                </UiButton>

                <UiButton
                  type="button"
                  className={`catalog-button ${
                    dialogo === 'eliminar'
                      ? 'danger'
                      : 'primary'
                  }`}
                  onClick={confirmarOperacion}
                  disabled={guardando}
                >
                  {guardando
                    ? 'Procesando...'
                    : tituloDialogo}
                </UiButton>

              </footer>

            </div>
          )}

        </dialog>
      )}

      {/* AYUDA Y DOCUMENTACIÓN */}

      <details className="catalog-documentacion">

        <summary>
          ¿Cómo administrar el catálogo?
        </summary>

        <div>

          <p>
            <strong>Nuevo producto:</strong> registra
            un producto con su nombre, categoría,
            precio e imagen.
          </p>

          <p>
            <strong>Editar:</strong> permite modificar
            los datos de un producto existente.
          </p>

          <p>
            <strong>Ocultar:</strong> cambia su
            disponibilidad conservando el registro.
          </p>

          <p>
            <strong>Publicar:</strong> vuelve a mostrar
            un producto en el catálogo.
          </p>

          <p>
            <strong>Dar de baja:</strong> ejecuta la
            operación de eliminación definida en el backend.
            Se recomienda ocultar productos cuando
            solo necesitas suspender su venta.
          </p>

          <p>
            <strong>Imágenes:</strong> utiliza archivos
            JPG, PNG o WEBP de hasta 5 MB.
          </p>

        </div>

      </details>

      <footer className="catalog-page-footer">
        FOCARELA · Administración del catálogo
      </footer>

    </main>
  );
}

export default WebAdmin;
