import React, { useEffect, useState } from 'react';
import './Pedidos.css';
import { listarProductos } from '../../api/producto/apiproducto';
import { listarClientes, crearCliente } from '../../api/cliente/apicliente';
import { crearPedido, listarPedidos, actualizarPedido } from '../../api/pedido/apipedido';
import { crearVenta } from '../../api/venta/apiventa';
import { listarUsuarios } from '../../api/usuario/apiusuario';
import { useAuth } from '../../context/AuthContext';
import { listarPedidosWeb, actualizarEstadoPedidoWeb } from '../../services/pedidosWeb';

function Pedidos() {
  const { usuario } = useAuth();

  const [vista, setVista] = useState('nuevo');
  const [productos, setProductos] = useState([]);
  const [clientes, setClientes] = useState([]);
  const [pedidosActivos, setPedidosActivos] = useState([]);

  const [carrito, setCarrito] = useState([]);
  const [idCliente, setIdCliente] = useState('');
  const [tipo, setTipo] = useState('Salón');
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [comprobante, setComprobante] = useState('Boleta');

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
      const [productosData, clientesData] = await Promise.all([
        listarProductos().catch(() => []),
        listarClientes().catch(() => []),
      ]);

      setProductos((productosData || []).filter(p => p.estado));
      
      let clientesValidos = clientesData || [];
      if (clientesValidos.length === 0) {
        try {
          const cliNuevo = await crearCliente({
            nombre: 'Cliente Mostrador',
            telefono: '999999999',
            correo: 'mostrador@focarela.com',
            direccion: 'Local Central',
          });
          clientesValidos = [cliNuevo];
        } catch (e) {
          console.error(e);
        }
      }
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
    const web = listarPedidosWeb();
    try {
      const data = await listarPedidos();
      const locales = (data || []).map(p => ({
        ...p,
        cliente: p.clienteNombre || p.cliente?.nombre || 'Cliente local',
        origen: 'Local',
      }));
      setPedidosActivos([...web, ...locales].sort((a, b) => new Date(b.fecha) - new Date(a.fecha)));
    } catch (err) {
      console.error(err);
      setPedidosActivos(web);
    }
  }

  async function avanzarEstado(pedido) {
    const siguiente = { Pendiente: 'En cocina', 'En cocina': 'Listo', Listo: 'Entregado' }[pedido.estado];
    if (!siguiente) return;

    if (pedido.origen === 'Web') {
      actualizarEstadoPedidoWeb(pedido.idPedido, siguiente);
      setPedidosActivos(prev => prev.map(p => p.idPedido === pedido.idPedido ? { ...p, estado: siguiente } : p));
    } else {
      try {
        await actualizarPedido(pedido.idPedido, {
          idCliente: pedido.idCliente || (pedido.cliente && pedido.cliente.idCliente),
          idUsuario: pedido.idUsuario || (pedido.usuario && pedido.usuario.idUsuario) || usuario?.idUsuario,
          estado: siguiente,
          detalles: (pedido.detalles || []).map(d => ({
            idProducto: d.idProducto || (d.producto && d.producto.idProducto),
            cantidad: d.cantidad,
          })),
        });
        setPedidosActivos(prev => prev.map(p => p.idPedido === pedido.idPedido ? { ...p, estado: siguiente } : p));
      } catch (e) {
        alert('Error al actualizar estado: ' + e.message);
      }
    }
  }

  const agregarProducto = (producto) => {
    setCarrito(prev => {
      const existe = prev.find(p => p.idProducto === producto.idProducto);
      if (existe) {
        return prev.map(p =>
          p.idProducto === producto.idProducto ? { ...p, cantidad: p.cantidad + 1 } : p
        );
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const quitarProducto = (idProducto) => {
    setCarrito(prev => prev.filter(p => p.idProducto !== idProducto));
  };

  const total = carrito.reduce((sum, p) => sum + (Number(p.precio || 0) * p.cantidad), 0);

  async function registrarPedido() {
    if (carrito.length === 0) {
      alert('Por favor agrega al menos un producto al pedido.');
      return;
    }
    if (!idCliente) {
      alert('Por favor selecciona un cliente.');
      return;
    }

    let userId = usuario?.idUsuario;
    if (!userId || userId === '1') {
      try {
        const uList = await listarUsuarios();
        if (Array.isArray(uList) && uList.length > 0) {
          userId = uList[0].idUsuario;
        }
      } catch (e) {
        console.error(e);
      }
    }

    setEnviando(true);
    try {
      const resPedido = await crearPedido({
        idCliente,
        idUsuario: userId,
        estado: 'Pendiente',
        detalles: carrito.map(p => ({
          idProducto: p.idProducto,
          cantidad: p.cantidad,
        })),
      });

      if (resPedido && resPedido.idPedido) {
        try {
          await crearVenta({
            idPedido: resPedido.idPedido,
            fechaVenta: new Date().toISOString().split('T')[0],
            total: total,
            metodoPago: metodoPago,
            estadoPago: 'Pagado',
          });
        } catch (eVenta) {
          console.warn('Registro de venta automático:', eVenta);
        }
      }

      alert(`✅ ¡Pedido registrado con éxito!\nTotal: S/ ${total.toFixed(2)}`);

      const movimientosCaja = JSON.parse(localStorage.getItem('movimientos_caja') || '[]');
      movimientosCaja.push({
        hora: new Date().toLocaleTimeString('es-PE'),
        pedido: resPedido?.idPedido || new Date().getTime(),
        concepto: carrito.map(p => `${p.cantidad}x ${p.nombre}`).join(', '),
        metodo: metodoPago,
        monto: total
      });
      localStorage.setItem('movimientos_caja', JSON.stringify(movimientosCaja));
      window.dispatchEvent(new CustomEvent('focarela:pedidos-actualizados'));

      setCarrito([]);
    } catch (err) {
      alert(`No se pudo registrar el pedido: ${err.message}`);
    } finally {
      setEnviando(false);
    }
  }

  function cambiarVista(nuevaVista) {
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
        <span
          className={vista === 'nuevo' ? 'tab activo' : 'tab'}
          onClick={() => cambiarVista('nuevo')}
        >
          Nuevo Pedido
        </span>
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
                    <span>{p.cantidad}x {p.nombre}</span>
                    <span>
                      S/ {(Number(p.precio) * p.cantidad).toFixed(2)}
                      <button className="quitar-btn" onClick={() => quitarProducto(p.idProducto)}>✕</button>
                    </span>
                  </div>
                ))}
              </div>
            )}

            <div className="carrito-total">Total: S/ {total.toFixed(2)}</div>

            <div className="form-row">
              <div className="form-field">
                <label>Cliente</label>
                <select value={idCliente} onChange={e => setIdCliente(e.target.value)}>
                  <option value="">Selecciona un cliente</option>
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
                  <option>Factura</option>
                </select>
              </div>
            </div>

            <button className="registrar-btn" onClick={registrarPedido} disabled={enviando}>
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
          {pedidosActivos.length === 0 ? (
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
                {pedidosActivos.map(p => (
                  <tr key={p.idPedido}>
                    <td>
                      <b>{p.idPedido}</b>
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
                      {(p.detalles || []).map(d => `${d.cantidad}x ${d.productoNombre || d.nombre || 'Item'}`).join(', ')}
                    </td>
                    <td>S/ {Number(p.total || 0).toFixed(2)}</td>
                    <td>
                      {p.estado !== 'Entregado' ? (
                        <button className="accion-btn" onClick={() => avanzarEstado(p)}>
                          Avanzar Estado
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
