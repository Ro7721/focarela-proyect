import React, { useState, useEffect } from 'react';
import './Pedidos.css';
import Topbar from '../../components/Topbar';

const productos = [
  { id: 1, nombre: 'Pizza Americana', precio: 32.00, icono: '🍕' },
  { id: 2, nombre: 'Pizza Hawaiana', precio: 35.00, icono: '🍍' },
  { id: 3, nombre: 'Pizza Pepperoni', precio: 38.00, icono: '🍕' },
  { id: 4, nombre: 'Calzone', precio: 28.00, icono: '🥟' },
  { id: 5, nombre: 'Inka Kola 1.5L', precio: 12.00, icono: '🥤' },
];

const ESTADOS = ['En Cocina', 'Listo', 'Entregado'];

let contadorPedido = 1;

function generarNumero() {
  const num = String(contadorPedido).padStart(3, '0');
  contadorPedido++;
  return `P-${num}`;
}

function ahora() {
  const d = new Date();
  return d.getHours().toString().padStart(2, '0') + ':' + d.getMinutes().toString().padStart(2, '0');
}

/** Lee los pedidos web guardados en localStorage */
function cargarPedidosAdmin() {
  try {
    return JSON.parse(localStorage.getItem('focarela_pedidos_admin') || '[]');
  } catch {
    return [];
  }
}

function Pedidos() {
  const [vista, setVista] = useState('activos');
  const [carrito, setCarrito] = useState([]);
  const [cliente, setCliente] = useState('');
  const [tipo, setTipo] = useState('Salón');
  const [metodoPago, setMetodoPago] = useState('Efectivo');
  const [comprobante, setComprobante] = useState('Boleta');
  const [pedidosActivos, setPedidosActivos] = useState(() => cargarPedidosAdmin());

  // ── Escuchar pedidos nuevos que llegan desde home.tsx en tiempo real ──
  useEffect(() => {
    const sincronizar = () => {
      setPedidosActivos(cargarPedidosAdmin());
    };

    // También escuchar el evento storage (por si se abre en otra pestaña)
    window.addEventListener('storage', sincronizar);
    window.addEventListener('focarela_nuevo_pedido', sincronizar);

    return () => {
      window.removeEventListener('storage', sincronizar);
      window.removeEventListener('focarela_nuevo_pedido', sincronizar);
    };
  }, []);

  // ── Persistir cambios de estado (avanzar/cerrar) en localStorage ──
  useEffect(() => {
    localStorage.setItem('focarela_pedidos_admin', JSON.stringify(pedidosActivos));
  }, [pedidosActivos]);



  const agregarProducto = (producto) => {
    setCarrito(prev => {
      const existe = prev.find(p => p.id === producto.id);
      if (existe) {
        return prev.map(p =>
          p.id === producto.id ? { ...p, cantidad: p.cantidad + 1 } : p
        );
      }
      return [...prev, { ...producto, cantidad: 1 }];
    });
  };

  const quitarProducto = (id) => {
    setCarrito(prev => prev.filter(p => p.id !== id));
  };

  const total = carrito.reduce((sum, p) => sum + p.precio * p.cantidad, 0);

  const registrarPedido = () => {
    if (carrito.length === 0) {
      alert('Agrega al menos un producto al carrito');
      return;
    }
    if (!cliente.trim()) {
      alert('Ingresa el nombre del cliente');
      return;
    }

    const nuevoPedido = {
      numero: generarNumero(),
      cliente: cliente.trim(),
      tipo,
      total,
      hora: ahora(),
      estado: 'En Cocina',
      metodoPago,
      comprobante,
    };

    setPedidosActivos(prev => [nuevoPedido, ...prev]);
    setCarrito([]);
    setCliente('');
    setVista('activos');
  };

  const avanzarEstado = (numero) => {
    setPedidosActivos(prev =>
      prev.map(p => {
        if (p.numero !== numero) return p;
        const idx = ESTADOS.indexOf(p.estado);
        if (idx < ESTADOS.length - 1) {
          return { ...p, estado: ESTADOS[idx + 1] };
        }
        return p;
      }).filter(p => p.estado !== 'Entregado' || p.numero === numero)
    );
  };

  const eliminarEntregado = (numero) => {
    setPedidosActivos(prev => prev.filter(p => p.numero !== numero));
  };

  const pedidosEnProceso = pedidosActivos.filter(p => p.estado !== 'Entregado');
  const pedidosEntregados = pedidosActivos.filter(p => p.estado === 'Entregado');

  return (
    <div className="pedidos-page">
      <Topbar titulo="🍕 Pedidos" />

      <div className="pedidos-tabs">
        <span className={vista === 'nuevo' ? 'tab activo' : 'tab'} onClick={() => setVista('nuevo')}>
          Nuevo Pedido
        </span>
        <span className={vista === 'activos' ? 'tab activo' : 'tab'} onClick={() => setVista('activos')}>
          Pedidos Activos
          {pedidosEnProceso.length > 0 && (
            <span className="tab-badge">{pedidosEnProceso.length}</span>
          )}
        </span>
      </div>

      {vista === 'nuevo' ? (
        <div className="pedidos-grid">
          <div className="menu-card">
            <h3>Menú - Seleccionar Productos</h3>
            <div className="productos-grid">
              {productos.map(p => (
                <div key={p.id} className="producto-card" onClick={() => agregarProducto(p)}>
                  <div className="producto-icono">{p.icono}</div>
                  <div className="producto-nombre">{p.nombre}</div>
                  <div className="producto-precio">S/ {p.precio.toFixed(2)}</div>
                </div>
              ))}
            </div>
          </div>

          <div className="carrito-card">
            <h3>Carrito</h3>
            {carrito.length === 0 ? (
              <p className="carrito-vacio">Carrito vacío</p>
            ) : (
              <div className="carrito-lista">
                {carrito.map(p => (
                  <div key={p.id} className="carrito-item">
                    <span>{p.cantidad}x {p.nombre}</span>
                    <span>
                      S/ {(p.precio * p.cantidad).toFixed(2)}
                      <button className="quitar-btn" onClick={() => quitarProducto(p.id)}>✕</button>
                    </span>
                  </div>
                ))}
              </div>
            )}
            <div className="carrito-total">Total: S/ {total.toFixed(2)}</div>
            <div className="form-row">
              <div className="form-field">
                <label>Cliente</label>
                <input type="text" placeholder="Nombre cliente" value={cliente} onChange={e => setCliente(e.target.value)} />
              </div>
              <div className="form-field">
                <label>Tipo</label>
                <select value={tipo} onChange={e => setTipo(e.target.value)}>
                  <option>Salón</option>
                  <option>Para llevar</option>
                  <option>Delivery</option>
                </select>
              </div>
            </div>
            <div className="form-row">
              <div className="form-field">
                <label>Método Pago</label>
                <select value={metodoPago} onChange={e => setMetodoPago(e.target.value)}>
                  <option>Efectivo</option>
                  <option>Tarjeta</option>
                  <option>Yape/Plin</option>
                </select>
              </div>
              <div className="form-field">
                <label>Comprobante</label>
                <select value={comprobante} onChange={e => setComprobante(e.target.value)}>
                  <option>Boleta</option>
                  <option>Factura</option>
                </select>
              </div>
            </div>
            <button className="registrar-btn" onClick={registrarPedido}>
              🍕 Registrar Pedido
            </button>
            <p className="registrar-nota">Al registrar: se crea ingreso en caja y actualiza inventario</p>
          </div>
        </div>
      ) : (
        <div className="activos-container">
          {/* Pedidos en Proceso */}
          <div className="activos-card">
            <h3 className="activos-titulo">Pedidos en Proceso</h3>
            {pedidosEnProceso.length === 0 ? (
              <p className="activos-vacio">No hay pedidos en proceso</p>
            ) : (
              <table className="activos-table">
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>ORIGEN</th>
                    <th>CLIENTE</th>
                    <th>TIPO</th>
                    <th>DETALLE</th>
                    <th>TOTAL</th>
                    <th>HORA</th>
                    <th>ESTADO</th>
                    <th>ACCIÓN</th>
                  </tr>
                </thead>
                <tbody>
                  {pedidosEnProceso.map(p => (
                    <tr key={p.numero} className={p.origen === 'web' ? 'fila-web' : ''}>
                      <td className="pedido-numero">{p.numero}</td>
                      <td>
                        {p.origen === 'web'
                          ? <span className="origen-badge origen-web" title="Pedido desde la web">🌐 Web</span>
                          : <span className="origen-badge origen-local" title="Pedido en tienda">🏪 Local</span>
                        }
                      </td>
                      <td>
                        <span>{p.cliente}</span>
                        {p.origen === 'web' && p.telefono && (
                          <div className="info-extra">📱 {p.telefono}</div>
                        )}
                        {p.origen === 'web' && p.tipo === 'Delivery' && p.direccion && (
                          <div className="info-extra">📍 {p.direccion}</div>
                        )}
                      </td>
                      <td>{p.tipo}</td>
                      <td className="detalle-items">
                        {p.items && p.items.length > 0
                          ? p.items.map((it, i) => (
                              <div key={i} className="detalle-linea">{it.cantidad}x {it.nombre}</div>
                            ))
                          : <span className="sin-detalle">—</span>
                        }
                        {p.nota && <div className="detalle-nota">📝 {p.nota}</div>}
                      </td>
                      <td>S/ {p.total.toFixed(2)}</td>
                      <td>{p.hora}</td>
                      <td>
                        <span className={`estado-pill estado-${p.estado.toLowerCase().replace(' ', '-')}`}>
                          {p.estado}
                        </span>
                      </td>
                      <td>
                        <button
                          className="accion-btn"
                          onClick={() => avanzarEstado(p.numero)}
                        >
                          → {ESTADOS[ESTADOS.indexOf(p.estado) + 1]}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>

          {/* Pedidos Entregados */}
          {pedidosEntregados.length > 0 && (
            <div className="activos-card entregados-card">
              <h3 className="activos-titulo">Pedidos Entregados</h3>
              <table className="activos-table">
                <thead>
                  <tr>
                    <th>N°</th>
                    <th>ORIGEN</th>
                    <th>CLIENTE</th>
                    <th>TIPO</th>
                    <th>DETALLE</th>
                    <th>TOTAL</th>
                    <th>HORA</th>
                    <th>ESTADO</th>
                    <th>ACCIÓN</th>
                  </tr>
                </thead>
                <tbody>
                  {pedidosEntregados.map(p => (
                    <tr key={p.numero} className="fila-entregada">
                      <td className="pedido-numero">{p.numero}</td>
                      <td>
                        {p.origen === 'web'
                          ? <span className="origen-badge origen-web">🌐 Web</span>
                          : <span className="origen-badge origen-local">🏪 Local</span>
                        }
                      </td>
                      <td>{p.cliente}</td>
                      <td>{p.tipo}</td>
                      <td className="detalle-items">
                        {p.items && p.items.length > 0
                          ? p.items.map((it, i) => (
                              <div key={i} className="detalle-linea">{it.cantidad}x {it.nombre}</div>
                            ))
                          : <span className="sin-detalle">—</span>
                        }
                      </td>
                      <td>S/ {p.total.toFixed(2)}</td>
                      <td>{p.hora}</td>
                      <td>
                        <span className="estado-pill estado-entregado">Entregado</span>
                      </td>
                      <td>
                        <button
                          className="accion-btn accion-cerrar"
                          onClick={() => eliminarEntregado(p.numero)}
                        >
                          ✕ Cerrar
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

export default Pedidos;