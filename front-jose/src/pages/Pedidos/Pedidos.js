import React, { useEffect, useState } from 'react';
import './Pedidos.css';
import { listarProductos } from '../../api/producto/apiproducto';
import { listarClientes, crearCliente } from '../../api/cliente/apicliente';
import { crearPedido, listarPedidos, actualizarPedido } from '../../api/pedido/apipedido';
import { crearVenta } from '../../api/venta/apiventa';
import { useAuth } from '../../context/AuthContext';
import { obtenerComprobantePorVenta, abrirPdfComprobante } from '../../api/comprobante/apicomprobante';

function Pedidos() {
  const { usuario } = useAuth();

  const esCocina = String(usuario?.rol || '').toUpperCase().includes('COCINA');
  const [vista, setVista] = useState(esCocina ? 'activos' : 'nuevo');
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pedidosActivos, setPedidosActivos] = useState([]);
 const [mostrarExito, setMostrarExito] = useState(false);
  const [carrito, setCarrito] = useState([]);
  const [idCliente, setIdCliente] = useState('');
  const [tipo, setTipo] = useState('Salón');
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [comprobante, setComprobante] = useState('Boleta');
  const [referencia, setReferencia] = useState('');
  const [dniCliente, setDniCliente] = useState('');
  const [rucCliente, setRucCliente] = useState('');
  const [razonSocialCliente, setRazonSocialCliente] = useState('');
  const [clienteNuevo, setClienteNuevo] = useState(false);
  const [nombreClienteNuevo, setNombreClienteNuevo] = useState('');
  const [telefonoClienteNuevo, setTelefonoClienteNuevo] = useState('');

  // Estado para el comprobante detallado
  const [comprobanteActivo, setComprobanteActivo] = useState(null);

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);

  useEffect(() => {
    cargarDatosIniciales();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function cargarDatosIniciales() {
    setCargando(true);
    setError(null);
    try {
      const [productosData, clientesData] = await Promise.all([listarProductos(), listarClientes()]);

      setProductos((productosData || []).filter(p => p.estado));

      const clientesValidos = Array.isArray(clientesData) ? clientesData : [];
      setClientes(clientesValidos);
      if (clientesValidos.length > 0 && !idCliente) {
        setIdCliente(clientesValidos[0].idCliente);
      }
    } catch (err) {
      setError('No se pudo cargar la información del servidor.');
      console.error(err);
    } finally {
      setCargando(false);
    }
  }

  async function cargarPedidosActivos() {
    try {
      const data = await listarPedidos();
      const locales = (Array.isArray(data) ? data : []).map(p => ({
        ...p,
        cliente:
          p.clienteNombre ||
          p.cliente?.nombre ||
          clientes.find(c => c.idCliente === p.idCliente)?.nombre ||
          (p.idCliente ? `Cliente ${String(p.idCliente).slice(0, 8)}` : 'Pedido histórico sin cliente'),
      }));
      setPedidosActivos(locales.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)));
    } catch (err) {
      console.error(err);
      setPedidosActivos([]);
    }
  }

  
	async function avanzarEstado(pedido) {
	if (!pedido.idCliente) {
		alert('Este pedido no tiene un cliente asociado.');
		return;
	}

	const siguiente = {
		Pendiente: 'En cocina',
		'En cocina': 'Listo',
		Listo: 'Entregado'
	}[pedido.estado];

	if (!siguiente) return;

	try {
		await actualizarPedido(pedido.idPedido, {
		idCliente: pedido.idCliente,
		idUsuario: pedido.idUsuario,
		estado: siguiente,
		tipoEntrega: pedido.tipoEntrega,
		metodoPago: pedido.metodoPago,
		referencia: pedido.referencia
		});

		setPedidosActivos(prev =>
		prev.map(p =>
			p.idPedido === pedido.idPedido
			? { ...p, estado: siguiente }
			: p
		)
		);

		window.dispatchEvent(
		new CustomEvent('focarela:pedidos-actualizados')
		);

	} catch (e) {
		alert('Error al actualizar estado: ' + e.message);
	}
	}


  const agregarProducto = producto => {
    setCarrito(prev => {
      const existe = prev.find(p => p.idProducto === producto.idProducto);
      if (existe) {
        return prev.map(p => (p.idProducto === producto.idProducto ? { ...p, cantidad: p.cantidad + 1 } : p));
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const cambiarCantidad = (idProducto, delta) => {
    setCarrito(prev =>
      prev
        .map(p => (p.idProducto === idProducto ? { ...p, cantidad: p.cantidad + delta } : p))
        .filter(p => p.cantidad > 0)
    );
  };

  const quitarProducto = idProducto => {
    setCarrito(prev => prev.filter(p => p.idProducto !== idProducto));
  };

  const total = carrito.reduce((sum, p) => sum + Number(p.precio || 0) * p.cantidad, 0);

  const obtenerNombreClienteActual = () => {
    if (clienteNuevo) return nombreClienteNuevo.trim() || 'Cliente Nuevo';
    const encontrado = clientes.find(c => String(c.idCliente) === String(idCliente));
    return encontrado?.nombre || 'Público General';
  };

  const obtenerTelefonoClienteActual = () => {
    if (clienteNuevo) return telefonoClienteNuevo || '-';
    const encontrado = clientes.find(c => String(c.idCliente) === String(idCliente));
    return encontrado?.telefono || '-';
  };

  // Esta función se usa SOLAMENTE para una vista previa local.
  // Un comprobante emitido siempre debe venir del backend.
  const construirVistaPrevia = () => {
    const totalPreview = carrito.reduce(
      (suma, item) => suma + Number(item.precio || 0) * Number(item.cantidad || 0),
      0
    );
    const subtotalPreview = totalPreview / 1.18;

    return {
      numeroPedido: 'Vista previa',
      idComprobante: null,
      numeroComprobante: null,
      fecha: new Date().toLocaleString('es-PE'),
      cajero: [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ') || 'Usuario',
      rolCajero: usuario?.rol || '',
      cliente: obtenerNombreClienteActual(),
      telefono: obtenerTelefonoClienteActual(),
      tipoAtencion: tipo,
      metodoPago,
      tipoComprobante: comprobante.toUpperCase(),
      dniCliente: comprobante === 'Ticket' ? dniCliente : '',
      rucCliente: comprobante === 'Factura' ? rucCliente : '',
      razonSocial: comprobante === 'Factura' ? razonSocialCliente : '',
      items: carrito.map(item => {
        const cantidad = Number(item.cantidad || 0);
        const precioUnitario = Number(item.precio || 0);
        return {
          nombre: item.nombre || 'Producto',
          cantidad,
          precioUnitario,
          subtotal: precioUnitario * cantidad,
        };
      }),
      subtotal: subtotalPreview,
      igv: totalPreview - subtotalPreview,
      total: totalPreview,
      esVistaPrevia: true,
    };
  };

  const abrirVistaPreviaComprobante = () => {
    if (carrito.length === 0) {
      alert('Agrega al menos un producto para previsualizar el comprobante.');
      return;
    }
    setComprobanteActivo(construirVistaPrevia());
  };

  // Normaliza la respuesta del endpoint GET /comprobante/venta/{idVenta}.
  // Los importes y datos de emisión se leen del backend, no se recalculan aquí.
  const normalizarComprobanteBackend = (respuesta, pedido = {}) => {
    const comprobanteBackend = respuesta?.data ?? respuesta;
    const ventaBackend = comprobanteBackend?.venta || comprobanteBackend?.ventaDTO || {};
    const pedidoBackend = comprobanteBackend?.pedido || ventaBackend?.pedido || pedido;
    const detallesBackend =
      comprobanteBackend?.detalles ||
      comprobanteBackend?.items ||
      comprobanteBackend?.detalleComprobantes ||
      ventaBackend?.detalles ||
      [];

    const numero = valor => (valor === null || valor === undefined ? '' : valor);
    const numeroSeguro = valor => {
      const n = Number(valor);
      return Number.isFinite(n) ? n : 0;
    };

    return {
      numeroPedido: numero(pedidoBackend?.idPedido || pedido?.idPedido),
      idComprobante: comprobanteBackend?.idComprobante || null,
      numeroComprobante:
        comprobanteBackend?.numeroComprobante || comprobanteBackend?.numero || '',
      fecha: comprobanteBackend?.fechaEmision || comprobanteBackend?.fecha || ventaBackend?.fechaVenta || '',
      cajero:
        comprobanteBackend?.nombreUsuario ||
        comprobanteBackend?.cajero ||
        [usuario?.nombre, usuario?.apellido].filter(Boolean).join(' ') ||
        'No especificado',
      rolCajero: comprobanteBackend?.rolUsuario || usuario?.rol || '',
      cliente:
        comprobanteBackend?.nombreCliente ||
        comprobanteBackend?.razonSocialCliente ||
        comprobanteBackend?.cliente?.nombre ||
        pedidoBackend?.cliente?.nombre ||
        pedidoBackend?.clienteNombre ||
        'Público general',
      telefono:
        comprobanteBackend?.telefonoCliente ||
        comprobanteBackend?.cliente?.telefono ||
        pedidoBackend?.cliente?.telefono ||
        '-',
      tipoAtencion: comprobanteBackend?.tipoAtencion || pedidoBackend?.tipo || '',
      metodoPago: comprobanteBackend?.metodoPago || ventaBackend?.metodoPago || '',
      tipoComprobante: String(comprobanteBackend?.tipoComprobante || '').toUpperCase(),
      dniCliente: comprobanteBackend?.dniCliente || '',
      rucCliente: comprobanteBackend?.rucCliente || '',
      razonSocial: comprobanteBackend?.razonSocialCliente || comprobanteBackend?.razonSocial || '',
      rucEmisor: comprobanteBackend?.rucEmisor || comprobanteBackend?.empresa?.ruc || '',
      direccionEmisor:
        comprobanteBackend?.direccionEmisor || comprobanteBackend?.empresa?.direccion || '',
      items: (Array.isArray(detallesBackend) ? detallesBackend : []).map(detalle => {
        const cantidad = numeroSeguro(detalle?.cantidad || 1);
        const precioUnitario = numeroSeguro(
          detalle?.precioUnitario ?? detalle?.precio ?? detalle?.producto?.precio
        );
        return {
          nombre:
            detalle?.descripcion ||
            detalle?.productoNombre ||
            detalle?.nombre ||
            detalle?.producto?.nombre ||
            'Producto',
          cantidad,
          precioUnitario,
          subtotal: numeroSeguro(
            detalle?.subtotal ?? detalle?.importe ?? precioUnitario * cantidad
          ),
        };
      }),
      subtotal: numeroSeguro(
        comprobanteBackend?.subtotal ?? comprobanteBackend?.opGravada ?? comprobanteBackend?.baseImponible
      ),
      igv: numeroSeguro(comprobanteBackend?.igv ?? comprobanteBackend?.montoIgv),
      total: numeroSeguro(comprobanteBackend?.total ?? ventaBackend?.total),
      estado: comprobanteBackend?.estado || comprobanteBackend?.estadoComprobante || '',
      esVistaPrevia: false,
    };
  };

  const verComprobanteDePedidoActivo = async pedido => {
    const idVenta = pedido.idVenta || pedido.venta?.idVenta;
    if (!idVenta) {
      alert('Este pedido todavía no tiene una venta asociada. El comprobante se consulta después de registrar el cobro en Caja.');
      return;
    }

    try {
      const respuesta = await obtenerComprobantePorVenta(idVenta);
      const comprobanteBackend = respuesta?.data ?? respuesta;
      if (!comprobanteBackend?.idComprobante) {
        throw new Error('El backend no devolvió un comprobante asociado a esta venta.');
      }
      setComprobanteActivo(normalizarComprobanteBackend(comprobanteBackend, pedido));
    } catch (err) {
      console.error('No se pudo cargar el comprobante:', err);
      alert(`No se pudo obtener el comprobante desde el servidor: ${err.message}`);
    }
  };

  async function registrarPedido() {
    if (carrito.length === 0) {
      alert('Por favor agrega al menos un producto al pedido.');
      return;
    }

    if (clienteNuevo) {
      if (!nombreClienteNuevo.trim() || !/^\d{9}$/.test(telefonoClienteNuevo)) {
        alert('Ingresa el nombre y un teléfono válido de 9 dígitos para el nuevo cliente.');
        return;
      }
    } else if (!idCliente) {
      alert('Selecciona un cliente antes de registrar el pedido.');
      return;
    }

    if (comprobante === 'Ticket' && !/^\d{8}$/.test(dniCliente)) {
      alert('El ticket requiere un DNI de 8 dígitos.');
      return;
    }

    if (comprobante === 'Factura' && (!/^\d{11}$/.test(rucCliente) || !razonSocialCliente.trim())) {
      alert('Ingresa una razón social y un RUC válido de 11 dígitos.');
      return;
    }

    const userId = usuario?.idUsuario;
    if (!userId) {
      alert('La sesión no contiene un usuario válido. Vuelve a iniciar sesión.');
      return;
    }

    setEnviando(true);
    let pedidoCreado = false;

    try {
      let clienteId = idCliente;

      if (clienteNuevo) {
        const respuestaCliente = await crearCliente({
          nombre: nombreClienteNuevo.trim(),
          telefono: telefonoClienteNuevo,
        });
        const clienteCreado = respuestaCliente?.data ?? respuestaCliente;
        clienteId = clienteCreado?.idCliente;
        if (!clienteId) {
          throw new Error(
            clienteCreado?.listMessage?.join(' ') ||
            'El servidor no devolvió el id del cliente creado.'
          );
        }
      }

      // El pedido guarda productos y cantidades. El backend debe obtener los precios
      // actuales desde la base de datos, no confiar en precios enviados por React.
      
	const respuestaPedido = await crearPedido({
	idCliente: clienteId,
	idUsuario: userId,
	estado: 'Pendiente',
	tipoEntrega: tipo,
	metodoPago: metodoPago,
	referencia: referencia.trim() || null,
	detalles: carrito.map(producto => ({
		idProducto: producto.idProducto,
		cantidad: producto.cantidad,
	})),
	});


      const resPedido = respuestaPedido?.data ?? respuestaPedido;
      if (!resPedido?.idPedido) {
        throw new Error(
          resPedido?.listMessage?.join(' ') ||
          'El servidor no confirmó la creación del pedido.'
        );
      }
      pedidoCreado = true;

      if (esCocina) {
        alert('Pedido registrado correctamente. El cobro y el comprobante se realizan desde Caja.');
        setCarrito([]);
        window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
        cambiarVista('activos');
        return;
      }

      // Se mantienen fechaVenta y total porque el endpoint actual podría exigirlos.
      // El backend debe recalcular el total usando los precios guardados en MySQL.
      const respuestaVenta = await crearVenta({
        idPedido: resPedido.idPedido,
        fechaVenta: new Date().toISOString().slice(0, 10),
        total: Number(total.toFixed(2)),
        metodoPago,
        estadoPago: 'PAGADO',
        tipoComprobante: comprobante.toUpperCase(),
        ...(comprobante === 'Ticket'
          ? {
              nombreCliente: clienteNuevo
                ? nombreClienteNuevo.trim()
                : clientes.find(c => String(c.idCliente) === String(clienteId))?.nombre || '',
              dniCliente,
            }
          : {}),
        ...(comprobante === 'Factura' ? { razonSocialCliente, rucCliente } : {}),
      });

      const venta = respuestaVenta?.data ?? respuestaVenta;
      if (venta?.type === 'error' || venta?.error) {
        throw new Error(venta?.listMessage?.join(' ') || venta?.message || 'El servidor rechazó el registro de la venta.');
      }

      const idVenta =
        venta?.idVenta ||
        venta?.venta?.idVenta ||
        venta?.data?.idVenta;

      if (!idVenta) {
        // No mostramos un comprobante falso. Evitamos que el usuario vuelva a enviar
        // el mismo pedido sin saber que el pedido ya quedó guardado.
        setCarrito([]);
        window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
        alert('El pedido y la solicitud de venta fueron enviados, pero el servidor no devolvió idVenta. Verifica la venta en Caja antes de volver a registrar para evitar duplicados.');
        return;
      }

      let respuestaComprobante;
      try {
        respuestaComprobante = await obtenerComprobantePorVenta(idVenta);
      } catch (errorComprobante) {
        setCarrito([]);
        window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
        alert(`La venta se registró, pero no se pudo consultar el comprobante. No vuelvas a registrar el pedido; verifica la venta en Caja. Detalle: ${errorComprobante.message}`);
        return;
      }

      const comprobanteBackend = respuestaComprobante?.data ?? respuestaComprobante;
      if (!comprobanteBackend?.idComprobante) {
        setCarrito([]);
        window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
        alert('La venta se registró, pero el backend no devolvió un comprobante válido. Verifica la venta en Caja antes de intentar nuevamente.');
        return;
      }

      setComprobanteActivo(normalizarComprobanteBackend(comprobanteBackend, {
        idPedido: resPedido.idPedido,
      }));
	  setMostrarExito(true);

      window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
      setCarrito([]);
      if (clienteNuevo) {
        setClienteNuevo(false);
        setNombreClienteNuevo('');
        setTelefonoClienteNuevo('');
        await cargarDatosIniciales();
      }
    } catch (err) {
      console.error('Error al registrar pedido/venta:', err);
      if (pedidoCreado) {
        alert(`El pedido sí quedó registrado, pero no se pudo completar el cobro/venta. No vuelvas a enviar el mismo pedido para evitar duplicarlo. Revisa Caja. Detalle: ${err.message}`);
        window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
      } else {
        alert(`No se pudo registrar el pedido: ${err.message}`);
      }
    } finally {
      setEnviando(false);
    }
  }

  function cambiarVista(nuevaVista) {
    if (esCocina && nuevaVista === 'nuevo') return;
    setVista(nuevaVista);
    if (nuevaVista === 'activos') {
      cargarPedidosActivos();
    }
  }

  const inicialesUsuario = `${(usuario?.nombre || 'U')[0]}${(usuario?.apellido || '')[0] || ''}`.toUpperCase();

  return (
    <div className="pedidos-page">
      {/* Encabezado estilo POS */}
      <header className="pedidos-topbar">
        <div className="topbar-brand">
          <span className="brand-pizza" aria-hidden="true">🍕</span>
          <div>
            <p className="eyebrow">PUNTO DE VENTA</p>
            <h1>Gestión de Pedidos</h1>
          </div>
        </div>

        <div className="topbar-user">
          <div className="user-meta">
            <strong>{usuario?.nombre ? `${usuario.nombre} ${usuario.apellido || ''}` : 'Usuario'}</strong>
            <span>{usuario?.rol || 'Administrador'}</span>
          </div>
          <div className="user-avatar">{inicialesUsuario}</div>
        </div>
      </header>

      {/* Navegación por pestañas */}
      <nav className="pedidos-tabs" aria-label="Vistas de pedidos">
        {!esCocina && (
          <button
            type="button"
            className={vista === 'nuevo' ? 'tab activo' : 'tab'}
            onClick={() => cambiarVista('nuevo')}
          >
            Nuevo Pedido
          </button>
        )}
        <button
          type="button"
          className={vista === 'activos' ? 'tab activo' : 'tab'}
          onClick={() => cambiarVista('activos')}
        >
          Pedidos Activos (En cocina y salón)
        </button>
      </nav>

      {cargando && <div className="estado-mensaje">Cargando catálogo...</div>}
      {error && <div className="estado-mensaje error">{error}</div>}

      {/* VISTA: NUEVO PEDIDO */}
      {!cargando && !error && vista === 'nuevo' && (
        <div className="pedidos-grid">
          {/* Columna izquierda: Menú */}
          <section className="menu-card">
            <div className="card-header-flex">
              <h3>Menú - Seleccionar Productos</h3>
              <span className="badge-count">{productos.length} disponibles</span>
            </div>

            <div className="productos-grid">
              {productos.map(p => (
                <button
                  type="button"
                  key={p.idProducto}
                  className="producto-card"
                  onClick={() => agregarProducto(p)}
                >
                  <div className="producto-icono">🍕</div>
                  <div className="producto-nombre">{p.nombre}</div>
                  <div className="producto-precio">S/ {Number(p.precio).toFixed(2)}</div>
                </button>
              ))}
            </div>
          </section>

          {/* Columna derecha: Carrito y Formulario */}
          <aside className="carrito-card">
            <div className="card-header-flex">
              <h3>Detalle del Pedido</h3>
              {carrito.length > 0 && (
                <button
                  type="button"
                  className="btn-preview-ticket"
                  onClick={abrirVistaPreviaComprobante}
                  title="Ver vista previa del comprobante"
                >
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2">
                    <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" />
                    <polyline points="14 2 14 8 20 8" />
                    <line x1="16" y1="13" x2="8" y2="13" />
                    <line x1="16" y1="17" x2="8" y2="17" />
                  </svg>
                  Vista previa
                </button>
              )}
            </div>

            {carrito.length === 0 ? (
              <div className="carrito-vacio">
                <span>🛒</span>
                <p>El pedido está vacío. Selecciona productos del menú.</p>
              </div>
            ) : (
              <div className="carrito-lista">
                {carrito.map(p => (
                  <div key={p.idProducto} className="carrito-item">
                    <div className="carrito-item-info">
                      <strong>{p.nombre}</strong>
                      <small>S/ {Number(p.precio).toFixed(2)} c/u</small>
                    </div>

                    <div className="carrito-item-controls">
                      <div className="qty-stepper">
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => cambiarCantidad(p.idProducto, -1)}
                          aria-label="Disminuir cantidad"
                        >
                          −
                        </button>
                        <span>{p.cantidad}</span>
                        <button
                          type="button"
                          className="qty-btn"
                          onClick={() => cambiarCantidad(p.idProducto, 1)}
                          aria-label="Aumentar cantidad"
                        >
                          +
                        </button>
                      </div>

                      <span className="item-subtotal">
                        S/ {(Number(p.precio) * p.cantidad).toFixed(2)}
                      </span>

                      <button
                        type="button"
                        className="quitar-btn"
                        onClick={() => quitarProducto(p.idProducto)}
                        title="Quitar producto"
                      >
                        ✕
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="carrito-total-box">
              <span>Total a pagar</span>
              <strong className="carrito-total">S/ {total.toFixed(2)}</strong>
            </div>

            <div className="form-row">
              <div className="form-field">
                <label>Cliente</label>
                <select
                  value={clienteNuevo ? '__nuevo__' : idCliente}
                  onChange={e => {
                    setClienteNuevo(e.target.value === '__nuevo__');
                    if (e.target.value !== '__nuevo__') setIdCliente(e.target.value);
                  }}
                >
                  <option value="">Selecciona un cliente</option>
                  <option value="__nuevo__">+ Registrar cliente</option>
                  {clientes.map(c => (
                    <option key={c.idCliente} value={c.idCliente}>
                      {c.nombre}
                    </option>
                  ))}
                </select>
              </div>

              <div className="form-field">
                <label>Tipo de Atención</label>
                <select value={tipo} onChange={e => setTipo(e.target.value)}>
                  <option>Salón</option>
                  <option>Para llevar</option>
                  <option>Delivery</option>
                </select>
              </div>
            </div>

            {clienteNuevo && (
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="nuevo-cliente">Nombre del cliente</label>
                  <input
                    id="nuevo-cliente"
                    value={nombreClienteNuevo}
                    onChange={e => setNombreClienteNuevo(e.target.value)}
                    placeholder="Nombre completo"
                    maxLength={100}
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="nuevo-telefono">Teléfono (9 dígitos)</label>
                  <input
                    id="nuevo-telefono"
                    value={telefonoClienteNuevo}
                    onChange={e => setTelefonoClienteNuevo(e.target.value.replace(/\D/g, '').slice(0, 9))}
                    placeholder="999888777"
                    inputMode="numeric"
                    maxLength={9}
                    required
                  />
                </div>
              </div>
            )}

            <div className="form-row">
              <div className="form-field">
                <label>Medio de Pago</label>
                <select value={metodoPago} onChange={e => setMetodoPago(e.target.value)}>
                  <option>Efectivo</option>
                  <option>Tarjeta</option>
                  <option>Yape/Plin</option>
                </select>
              </div>

              <div className="form-field">
                <label>Tipo de Comprobante</label>
                <select value={comprobante} onChange={e => setComprobante(e.target.value)}>
                  <option>Boleta</option>
                  <option>Ticket</option>
                  <option>Factura</option>
                </select>
              </div>
			  <div className="form-field">
					<label>Referencia del pedido</label>
					<input
						type="text"
						value={referencia}
						onChange={e => setReferencia(e.target.value)}
						placeholder="Ingresa una referencia"
					/>
				</div>
            </div>

            {comprobante === 'Ticket' && (
              <div className="form-field">
                <label htmlFor="dni-ticket">DNI del cliente (8 dígitos)</label>
                <input
                  id="dni-ticket"
                  value={dniCliente}
                  onChange={e => setDniCliente(e.target.value.replace(/\D/g, '').slice(0, 8))}
                  placeholder="Ej. 74125896"
                  inputMode="numeric"
                  maxLength={8}
                  required
                />
              </div>
            )}

            {comprobante === 'Factura' && (
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="ruc-factura">RUC (11 dígitos)</label>
                  <input
                    id="ruc-factura"
                    value={rucCliente}
                    onChange={e => setRucCliente(e.target.value.replace(/\D/g, '').slice(0, 11))}
                    placeholder="20123456789"
                    inputMode="numeric"
                    maxLength={11}
                    required
                  />
                </div>
                <div className="form-field">
                  <label htmlFor="razon-social">Razón social</label>
                  <input
                    id="razon-social"
                    value={razonSocialCliente}
                    onChange={e => setRazonSocialCliente(e.target.value)}
                    placeholder="Empresa S.A.C."
                    maxLength={150}
                    required
                  />
                </div>

              </div>
            )}

            <button
              type="button"
              className="registrar-btn"
              onClick={registrarPedido}
              disabled={enviando}
            >
              {enviando ? 'Procesando...' : '🍕 Confirmar y Enviar Pedido'}
            </button>

            <p className="registrar-nota">
              ✓ El pedido se enviará al área de cocina y caja automáticamente.
            </p>
          </aside>
        </div>
      )}

      {/* VISTA: PEDIDOS ACTIVOS */}
      {!cargando && !error && vista === 'activos' && (
        <section className="menu-card">
          <div className="card-header-flex">
            <h3>Pedidos en Curso</h3>
            <button type="button" className="btn-refresh" onClick={cargarPedidosActivos}>
              ↻ Actualizar lista
            </button>
          </div>

          {pedidosActivos.length === 0 ? (
            <div className="carrito-vacio">
              <p>No hay pedidos pendientes en este momento.</p>
            </div>
          ) : (
            <div className="table-scroll">
              <table className="usuarios-table">
                <thead>
                  <tr>
                    <th>PEDIDO</th>
                    <th>CLIENTE / DESTINO</th>
                    <th>ESTADO</th>
                    <th>DETALLE DE PRODUCTOS</th>
                    <th>TOTAL</th>
                    <th>ACCIONES</th>
                  </tr>
                </thead>
                <tbody>
                  {pedidosActivos.map(p => (
                    <tr key={p.idPedido}>
                      <td>
                        <strong className="pedido-id">#{p.idPedido}</strong>
                        <div className="info-extra">
                          {p.fecha ? new Date(p.fecha).toLocaleString('es-PE') : '-'}
                        </div>
                      </td>
                      <td>
                        <strong>{p.cliente || p.clienteNombre || 'Cliente'}</strong>
                        <div className="info-extra">
                          {p.telefono || ''} {p.direccion ? `· ${p.direccion}` : ''}
                        </div>
                      </td>
                      <td>
                        <span
                          className={`estado-pill estado-${(p.estado || '')
                            .toLowerCase()
                            .replaceAll(' ', '-')}`}
                        >
                          <span className="dot" />
                          {p.estado}
                        </span>
                      </td>
                      <td className="td-detalles">
                        {(p.detalles || [])
                          .map(d => `${d.cantidad}x ${d.productoNombre || d.nombre || 'Item'}`)
                          .join(', ')}
                      </td>
                      <td>
                        <strong>S/ {Number(p.total || 0).toFixed(2)}</strong>
                      </td>
                      <td>
                        <div className="action-buttons">
                          <button
                            type="button"
                            className="btn-action btn-ticket"
                            onClick={() => verComprobanteDePedidoActivo(p)}
                            title="Ver e imprimir comprobante"
                          >
                            🧾 Comprobante
                          </button>

                          {p.estado !== 'Entregado' ? (
                            <button
                              type="button"
                              className="btn-action accion-btn"
                              onClick={() => avanzarEstado(p)}
                              disabled={!p.idCliente}
                              title={
                                !p.idCliente
                                  ? 'El pedido no tiene cliente asociado'
                                  : 'Avanzar al siguiente estado'
                              }
                            >
                              Avanzar Estado →
                            </button>
                          ) : (
                            <span className="badge-completado">✓ Completado</span>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* MODAL DE COMPROBANTE CON TODO EL DETALLE */}
      {comprobanteActivo && (
        <div className="modal-overlay" role="dialog" aria-modal="true">
          <div className="receipt-modal">
            <div className="receipt-actions-top no-print">
              <span className="receipt-badge">
                {comprobanteActivo.esVistaPrevia ? 'VISTA PREVIA' : 'COMPROBANTE DEL SERVIDOR'}
              </span>
              <button
                type="button"
                className="btn-close-modal"
                onClick={() => setComprobanteActivo(null)}
                aria-label="Cerrar comprobante"
              >
                ×
              </button>
            </div>

            <div className="receipt-paper" id="comprobante-imprimible">
              <div className="receipt-header">
                <div className="receipt-logo">🍕 FOCARELA PIZZERÍA</div>
                {(comprobanteActivo.rucEmisor || comprobanteActivo.direccionEmisor) && (
                  <p>
                    {comprobanteActivo.rucEmisor ? `RUC: ${comprobanteActivo.rucEmisor}` : ''}
                    {comprobanteActivo.rucEmisor && comprobanteActivo.direccionEmisor ? ' · ' : ''}
                    {comprobanteActivo.direccionEmisor || ''}
                  </p>
                )}
                <div className="receipt-doc-box">
                  <strong>{comprobanteActivo.tipoComprobante || 'COMPROBANTE'}</strong>
                  {comprobanteActivo.numeroComprobante && (
                    <span>Comprobante: {comprobanteActivo.numeroComprobante}</span>
                  )}
                  <span>N° Pedido: #{comprobanteActivo.numeroPedido}</span>
                </div>
              </div>

              <div className="receipt-meta">
                {comprobanteActivo.fecha && <div><span>Fecha y hora:</span><strong>{comprobanteActivo.fecha}</strong></div>}
                {comprobanteActivo.cajero && <div><span>Atendido por:</span><strong>{comprobanteActivo.cajero}{comprobanteActivo.rolCajero ? ` (${comprobanteActivo.rolCajero})` : ''}</strong></div>}
                <div><span>Cliente:</span><strong>{comprobanteActivo.cliente}</strong></div>
                {comprobanteActivo.telefono !== '-' && (
                  <div><span>Teléfono:</span><strong>{comprobanteActivo.telefono}</strong></div>
                )}
                {comprobanteActivo.dniCliente && (
                  <div><span>DNI:</span><strong>{comprobanteActivo.dniCliente}</strong></div>
                )}
                {comprobanteActivo.rucCliente && (
                  <>
                    <div><span>RUC:</span><strong>{comprobanteActivo.rucCliente}</strong></div>
                    <div><span>Razón Social:</span><strong>{comprobanteActivo.razonSocial}</strong></div>
                  </>
                )}
                {comprobanteActivo.tipoAtencion && <div><span>Tipo de atención:</span><strong>{comprobanteActivo.tipoAtencion}</strong></div>}
                {comprobanteActivo.metodoPago && <div><span>Medio de pago:</span><strong>{comprobanteActivo.metodoPago}</strong></div>}
                <div>
                  <span>Estado:</span>
                  <strong>{comprobanteActivo.esVistaPrevia ? 'VISTA PREVIA - NO EMITIDO' : (comprobanteActivo.estado || 'Registrado en el servidor')}</strong>
                </div>
              </div>

              <table className="receipt-table">
                <thead>
                  <tr>
                    <th>CANT.</th>
                    <th>DESCRIPCIÓN</th>
                    <th>P. UNIT</th>
                    <th>IMPORTE</th>
                  </tr>
                </thead>
                <tbody>
                  {(comprobanteActivo.items || []).map((item, idx) => (
                    <tr key={idx}>
                      <td>{item.cantidad}</td>
                      <td>{item.nombre}</td>
                      <td>S/ {Number(item.precioUnitario || 0).toFixed(2)}</td>
                      <td>S/ {Number(item.subtotal || 0).toFixed(2)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <div className="receipt-totals">
                {comprobanteActivo.subtotal > 0 && <div><span>Op. Gravada (Subtotal):</span><span>S/ {Number(comprobanteActivo.subtotal).toFixed(2)}</span></div>}
                {comprobanteActivo.igv > 0 && <div><span>IGV:</span><span>S/ {Number(comprobanteActivo.igv).toFixed(2)}</span></div>}
                <div className="receipt-grand-total">
                  <span>TOTAL:</span>
                  <span>S/ {Number(comprobanteActivo.total || 0).toFixed(2)}</span>
                </div>
              </div>

              <div className="receipt-footer">
                {comprobanteActivo.esVistaPrevia && <p>Vista previa: este documento no acredita una emisión tributaria.</p>}
                <p>¡Gracias por su preferencia!</p>
              </div>
            </div>

            <div className="receipt-actions-bottom no-print">
              <button
                type="button"
                className="btn-secondary"
                onClick={() => setComprobanteActivo(null)}
              >
                Cerrar
              </button>

              {comprobanteActivo.idComprobante ? (
                <>
                  <button
                    type="button"
                    className="btn-secondary"
                    onClick={() => abrirPdfComprobante(comprobanteActivo.idComprobante, false)}
                  >
                    📄 Ver PDF
                  </button>
                  <button
                    type="button"
                    className="btn-primary"
                    onClick={() => abrirPdfComprobante(comprobanteActivo.idComprobante, true)}
                  >
                    ⬇️ Descargar PDF
                  </button>
                </>
              ) : comprobanteActivo.esVistaPrevia ? (
                <button
                  type="button"
                  className="btn-primary"
                  onClick={() => window.print()}
                >
                  🖨️ Imprimir vista previa
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}

		{/* MODAL DE REGISTRO EXITOSO */}
		{mostrarExito && (
		<div className="exito-overlay">
			<div
			className="exito-modal"
			role="dialog"
			aria-modal="true"
			aria-labelledby="titulo-exito"
			>
			<div className="exito-icono">
				✓
			</div>

			<h2 id="titulo-exito">
				¡Pedido registrado!
			</h2>

			<p>
				El pedido se ha registrado correctamente
				en el sistema FOCARELA.
			</p>

			<button
				type="button"
				className="exito-btn"
				onClick={() => setMostrarExito(false)}
			>
				Aceptar
			</button>
			</div>
		</div>
		)}

    </div>
  );
}

export default Pedidos;