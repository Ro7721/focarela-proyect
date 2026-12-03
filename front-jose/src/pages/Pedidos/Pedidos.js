import React, { useEffect, useState } from 'react';
import './Pedidos.css';
import { listarProductos } from '../../api/producto/apiproducto';
import { listarClientes, crearCliente } from '../../api/cliente/apicliente';
import { crearPedido, listarPedidos, actualizarEstadoPedido } from '../../api/pedido/apipedido';
import { crearVenta } from '../../api/venta/apiventa';
import { useAuth } from '../../context/AuthContext';
import { mostrarNumeroPedido } from '../../utils/numeroPedido';

const fechaLocal = () => {
  const hoy = new Date();
  return `${hoy.getFullYear()}-${String(hoy.getMonth() + 1).padStart(2, '0')}-${String(hoy.getDate()).padStart(2, '0')}`;
};

const estadoSiguiente = estado => {
  const normalizado = String(estado || '').trim().toLocaleLowerCase('es-PE');
  if (normalizado === 'pendiente') return 'En cocina';
  if (normalizado === 'en cocina') return 'Listo';
  if (normalizado === 'listo') return 'Entregado';
  return '';
};

function Pedidos() {
  const { usuario } = useAuth();

  const esCocina = String(usuario?.rol || '').toUpperCase().includes('COCINA');
  const [vista, setVista] = useState(esCocina ? 'activos' : 'nuevo');
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pedidosActivos, setPedidosActivos] = useState([]);
  const [filtroCliente, setFiltroCliente] = useState('todos');

  const [carrito, setCarrito] = useState([]);
  const [idCliente, setIdCliente] = useState('');
  const [tipo, setTipo] = useState('Salón');
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [comprobante, setComprobante] = useState('Boleta');
  const [dniCliente, setDniCliente] = useState('');
  const [rucCliente, setRucCliente] = useState('');
  const [razonSocialCliente, setRazonSocialCliente] = useState('');
  const [clienteNuevo, setClienteNuevo] = useState(false);
  const [nombreClienteNuevo, setNombreClienteNuevo] = useState('');
  const [telefonoClienteNuevo, setTelefonoClienteNuevo] = useState('');

  const [cargando, setCargando] = useState(true);
  const [error, setError] = useState(null);
  const [enviando, setEnviando] = useState(false);
  const [pedidoActualizando, setPedidoActualizando] = useState('');
  const [notificacion, setNotificacion] = useState('');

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
      const locales = (Array.isArray(data) ? data : []).map(p => {
        const cliente = p.cliente || clientes.find(c => String(c.idCliente) === String(p.idCliente));
        return { ...p,
          cliente: p.clienteNombre || cliente?.nombre || (p.idCliente ? `Cliente ${String(p.idCliente).slice(0, 8)}` : 'Pedido histórico sin cliente'),
          telefono: p.telefono || cliente?.telefono || '', direccion: p.direccion || cliente?.direccion || '',
        };
      });
      setPedidosActivos(locales.sort((a, b) => new Date(b.fecha) - new Date(a.fecha)));
    } catch (err) {
      console.error(err);
      setPedidosActivos([]);
    }
  }

  async function avanzarEstado(pedido) {
    if (!pedido.idCliente) {
      alert('Este pedido histórico no tiene un cliente asociado. Completa el registro en la base de datos antes de actualizarlo.');
      return;
    }
    const siguiente = estadoSiguiente(pedido.estado);
    if (!siguiente) return;

    setPedidoActualizando(pedido.idPedido);
    try {
      const respuesta = await actualizarEstadoPedido(pedido.idPedido, siguiente);
      if (respuesta?.type === 'error' || respuesta?.estado !== siguiente) {
        throw new Error(respuesta?.listMessage?.join(' ') || 'El servidor no confirmó el nuevo estado.');
      }
      await cargarPedidosActivos();
      setNotificacion(siguiente === 'Entregado'
        ? `Pedido ${mostrarNumeroPedido(pedido.numeroPedido)} finalizado. La venta quedó registrada y Caja puede contabilizar el ingreso.`
        : `Pedido ${mostrarNumeroPedido(pedido.numeroPedido)} actualizado: ${pedido.estado} → ${siguiente}.`);
      window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));
    } catch (e) {
      alert('Error al actualizar estado: ' + e.message);
    } finally {
      setPedidoActualizando('');
    }
  }

  const agregarProducto = (producto) => {
    setCarrito(prev => {
      const existe = prev.find(p => p.idProducto === producto.idProducto);
      if (existe) {
        return prev.map(p =>
          p.idProducto === producto.idProducto ? { ...p, cantidad: Math.min(99, p.cantidad + 1) } : p
        );
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const quitarProducto = (idProducto) => {
    setCarrito(prev => prev.filter(p => p.idProducto !== idProducto));
  };

  const cambiarCantidad = (idProducto, delta) => {
    setCarrito(prev => prev.map(p => p.idProducto === idProducto
      ? { ...p, cantidad: Math.max(0, Math.min(99, p.cantidad + delta)) }
      : p).filter(p => p.cantidad > 0));
  };

  const total = carrito.reduce((sum, p) => sum + (Number(p.precio || 0) * p.cantidad), 0);
  const pedidosFiltrados = pedidosActivos.filter(p => filtroCliente === 'todos' || String(p.idCliente) === String(filtroCliente));

  async function registrarPedido() {
    if (carrito.length === 0) {
      alert('Por favor agrega al menos un producto al pedido.');
      return;
    }
    if ((clienteNuevo && (!nombreClienteNuevo.trim() || !/^\d{9}$/.test(telefonoClienteNuevo))) || (!clienteNuevo && !idCliente)) {
      alert('Selecciona un cliente o ingresa nombre y teléfono válido para registrarlo.');
      return;
    }
    if (comprobante === 'Ticket' && (!/^\d{8}$/.test(dniCliente) || !(clienteNuevo ? nombreClienteNuevo.trim() : clientes.find(c => c.idCliente === idCliente)?.nombre))) { alert('El ticket requiere nombre y un DNI de 8 dígitos.'); return; }
    if (comprobante === 'Factura' && (!/^\d{11}$/.test(rucCliente) || !razonSocialCliente.trim())) { alert('Ingresa una razón social y un RUC válido de 11 dígitos.'); return; }

    const userId = usuario?.idUsuario;
    if (!userId) { alert('La sesión no contiene un usuario válido. Vuelve a iniciar sesión.'); return; }

    setEnviando(true);
    try {
      let clienteId = idCliente;
      if (clienteNuevo) {
        const clienteCreado = await crearCliente({ nombre: nombreClienteNuevo.trim(), telefono: telefonoClienteNuevo });
        clienteId = clienteCreado?.idCliente;
        if (!clienteId) throw new Error(clienteCreado?.listMessage?.join(' ') || 'El backend no confirmó el cliente.');
      }
      const resPedido = await crearPedido({
        idCliente: clienteId,
        idUsuario: userId,
        estado: 'Pendiente',
        metodoPago,
        tipoEntrega: tipo,
        detalles: carrito.map(p => ({
          idProducto: p.idProducto,
          cantidad: p.cantidad,
        })),
      });

      if (!resPedido?.idPedido) throw new Error(resPedido?.listMessage?.join(' ') || 'El backend no confirmó el pedido.');
      if (esCocina) {
        alert('Pedido registrado. El cobro y el comprobante se registran desde Caja con una cuenta autorizada.');
        setCarrito([]); cambiarVista('activos'); return;
      }
      const venta = await crearVenta({
            idPedido: resPedido.idPedido,
            fechaVenta: fechaLocal(),
            total: total,
            metodoPago: metodoPago,
            estadoPago: 'PAGADO',
            tipoComprobante: comprobante.toUpperCase(),
            ...(comprobante.toUpperCase() === 'TICKET' ? { nombreCliente: clienteNuevo ? nombreClienteNuevo.trim() : clientes.find(c => c.idCliente === clienteId)?.nombre || '', dniCliente } : {}),
            ...(comprobante.toUpperCase() === 'FACTURA' ? { razonSocialCliente, rucCliente } : {}),
          });
      if (venta?.type === 'error') throw new Error(venta?.listMessage?.join(' ') || 'La venta no fue confirmada.');

      alert(`✅ ¡Pedido registrado con éxito!\nTotal: S/ ${total.toFixed(2)}`);

      window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));

      setCarrito([]);
    } catch (err) {
      alert(`No se pudo registrar el pedido: ${err.message}`);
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

  return (
    <div className="pedidos-page">
      <div className="pedidos-header">
        <h1>Gestión de Pedidos</h1>
      </div>

      <div className="pedidos-tabs">
        {!esCocina && <span
          className={vista === 'nuevo' ? 'tab activo' : 'tab'}
          onClick={() => cambiarVista('nuevo')}
          role="button" tabIndex={0} onKeyDown={e => e.key === 'Enter' && cambiarVista('nuevo')}
        >Nuevo Pedido</span>}
        <span
          className={vista === 'activos' ? 'tab activo' : 'tab'}
          onClick={() => cambiarVista('activos')}
        >
          Pedidos Activos (En cocina y salón)
        </span>
      </div>

      {cargando && <p style={{ padding: '20px' }}>Cargando catálogo...</p>}
      {error && <p style={{ color: '#c0392b', padding: '20px' }}>{error}</p>}

      {!cargando && !error && vista === 'nuevo' && (
        <div className="pedidos-grid">
          <div className="menu-card">
            <h3>Menú - Seleccionar Productos</h3>
            <div className="productos-grid">
              {productos.map(p => (
                <div key={p.idProducto} className="producto-card" onClick={() => agregarProducto(p)}>
                  <div className="producto-icono">🍕</div>
                  <div className="producto-nombre">{p.nombre}</div>
                  <div className="producto-precio">S/ {Number(p.precio).toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="carrito-card">
            <h3>Detalle del Pedido</h3>

            {carrito.length === 0 ? (
              <p className="carrito-vacio">El pedido está vacío</p>
            ) : (
              <div className="carrito-lista">
                {carrito.map(p => (
                  <div key={p.idProducto} className="carrito-item">
                    <span className="carrito-producto-nombre">{p.nombre}<small>S/ {Number(p.precio).toFixed(2)} c/u</small></span>
                    <div className="carrito-cantidad">
                      <button type="button" onClick={() => cambiarCantidad(p.idProducto, -1)} aria-label={`Reducir ${p.nombre}`}>−</button>
                      <strong>{p.cantidad}</strong>
                      <button type="button" onClick={() => cambiarCantidad(p.idProducto, 1)} disabled={p.cantidad >= 99} aria-label={`Aumentar ${p.nombre}`}>+</button>
                      <b>S/ {(Number(p.precio) * p.cantidad).toFixed(2)}</b>
                      <button type="button" className="quitar-btn" onClick={() => quitarProducto(p.idProducto)} aria-label={`Quitar ${p.nombre}`}>×</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="carrito-total">Total: S/ {total.toFixed(2)}</div>

            <div className="form-row">
              <div className="form-field">
                <label>Cliente</label>
                <select value={clienteNuevo ? '__nuevo__' : idCliente} onChange={e => { setClienteNuevo(e.target.value === '__nuevo__'); if (e.target.value !== '__nuevo__') setIdCliente(e.target.value); }}>
                  <option value="">Selecciona un cliente</option>
                  <option value="__nuevo__">+ Registrar cliente</option>
                  {clientes.map(c => (
                    <option key={c.idCliente} value={c.idCliente}>{c.nombre}</option>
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

            {clienteNuevo && <div className="form-row">
              <div className="form-field"><label htmlFor="nuevo-cliente">Nombre del cliente</label><input id="nuevo-cliente" value={nombreClienteNuevo} onChange={e => setNombreClienteNuevo(e.target.value)} maxLength={100} required /></div>
              <div className="form-field"><label htmlFor="nuevo-telefono">Teléfono (9 dígitos)</label><input id="nuevo-telefono" value={telefonoClienteNuevo} onChange={e => setTelefonoClienteNuevo(e.target.value.replace(/\D/g, '').slice(0, 9))} inputMode="numeric" maxLength={9} required /></div>
            </div>}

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
            </div>

            {comprobante === 'Ticket' && <div className="form-field"><label htmlFor="dni-ticket">DNI del cliente</label><input id="dni-ticket" value={dniCliente} onChange={e => setDniCliente(e.target.value.replace(/\D/g, '').slice(0, 8))} inputMode="numeric" maxLength={8} required /></div>}
            {comprobante === 'Factura' && <div className="form-row"><div className="form-field"><label htmlFor="ruc-factura">RUC (11 dígitos)</label><input id="ruc-factura" value={rucCliente} onChange={e => setRucCliente(e.target.value.replace(/\D/g, '').slice(0, 11))} inputMode="numeric" maxLength={11} required /></div><div className="form-field"><label htmlFor="razon-social">Razón social</label><input id="razon-social" value={razonSocialCliente} onChange={e => setRazonSocialCliente(e.target.value)} maxLength={150} required /></div></div>}

            <button type="button" className="registrar-btn" onClick={registrarPedido} disabled={enviando}>
              {enviando ? 'Procesando...' : '🍕 Confirmar y Enviar Pedido'}
            </button>
            <p className="registrar-nota">
              ✓ El pedido se enviará al área de cocina y caja automáticamente.
            </p>
          </div>
        </div>
      )}

      {!cargando && !error && vista === 'activos' && (
        <div className="menu-card">
          {notificacion && <div className="pedido-notificacion" role="status"><span>✓</span>{notificacion}<button type="button" onClick={() => setNotificacion('')} aria-label="Cerrar notificación">×</button></div>}
          <div className="pedido-filtros"><label>Filtrar por cliente<select value={filtroCliente} onChange={e => setFiltroCliente(e.target.value)}><option value="todos">Todos los clientes</option>{clientes.map(c => <option key={c.idCliente} value={c.idCliente}>{c.nombre} · {c.telefono}</option>)}</select></label><button type="button" className="pedido-recargar" onClick={cargarPedidosActivos}>Actualizar pedidos</button></div>
          {pedidosFiltrados.length === 0 ? (
            <p>No hay pedidos pendientes en este momento.</p>
          ) : (
            <table className="usuarios-table">
              <thead>
                <tr>
                  <th>PEDIDO</th>
                  <th>CLIENTE / DESTINO</th>
                  <th>ESTADO</th>
                  <th>DETALLE DE PRODUCTOS</th>
                  <th>TOTAL</th>
                  <th>ACCIÓN</th>
                </tr>
              </thead>
              <tbody>
                {pedidosFiltrados.map(p => (
                  <tr key={p.idPedido}>
                    <td>
                      <b>{mostrarNumeroPedido(p.numeroPedido)}</b>
                      <div className="info-extra">{p.fecha ? new Date(p.fecha).toLocaleString('es-PE') : '-'}</div>
                    </td>
                    <td>
                      {p.cliente || p.clienteNombre || 'Cliente'}
                      <div className="info-extra">{p.telefono || ''} {p.direccion ? `· ${p.direccion}` : ''}</div>
                    </td>
                    <td>
                      <span className={`estado-pill estado-${(p.estado || '').toLowerCase().replaceAll(' ', '-')}`}>
                        {p.estado}
                      </span>
                    </td>
                    <td>
                      <details className="pedido-detalles"><summary>{(p.detalles || []).reduce((suma, d) => suma + Number(d.cantidad || 0), 0)} unidades · Ver detalle</summary><ul>{(p.detalles || []).map((d, index) => <li key={d.idDetalle || index}><span>{d.cantidad} × {d.productoNombre || d.nombre || 'Producto'}</span><small>S/ {Number(d.precioUnitario || 0).toFixed(2)} c/u · S/ {Number(d.subtotal ?? (Number(d.precioUnitario || 0) * Number(d.cantidad || 0))).toFixed(2)}</small></li>)}</ul><small>{p.tipoEntrega || 'Atención'}{p.metodoPago ? ` · ${p.metodoPago}` : ''}{p.nota ? ` · ${p.nota}` : ''}</small></details>
                    </td>
                    <td>S/ {Number(p.total || 0).toFixed(2)}</td>
                    <td>
                      {String(p.estado || '').trim().toLocaleLowerCase('es-PE') !== 'entregado' ? (
                        <button className="accion-btn" onClick={() => avanzarEstado(p)} disabled={!p.idCliente || !estadoSiguiente(p.estado) || pedidoActualizando === p.idPedido} title={!p.idCliente ? 'El pedido no tiene cliente asociado' : 'Avanzar al siguiente estado'}>
                          {pedidoActualizando === p.idPedido ? 'Guardando…' : `→ ${{ 'pendiente': 'Enviar a cocina', 'en cocina': 'Marcar listo', 'listo': 'Marcar entregado' }[String(p.estado || '').trim().toLocaleLowerCase('es-PE')] || 'Avanzar'}`}
                        </button>
                      ) : (
                        <span style={{ color: '#2e7d32', fontWeight: 'bold' }}>✓ Completado</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}
    </div>
  );
}

export default Pedidos;
