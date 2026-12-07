import React from "react";
import ProductoCatalogoCard from "./ProductoCatalogoCard";

export default function CatalogoProductos({ productos, productosVisibles, busqueda, setBusqueda, carrito, formularioBloqueado, agregarProducto }) {
  return (

                <section className="menu-card">
                  <div className="card-header-flex">
                    <div>
                      <h3>Menú de productos</h3>

                      <p className="pedido-descripcion">
                        Selecciona los productos del pedido.
                      </p>
                    </div>

                    <span className="badge-count">
                      {productos.length} disponibles
                    </span>
                  </div>

                  <div className="pedido-buscador">
                    <label htmlFor="buscar-producto">
                      Buscar producto
                    </label>

                    <input
                      id="buscar-producto"
                      type="search"
                      value={busqueda}
                      placeholder="Buscar pizza, bebida..."
                      onChange={e => setBusqueda(e.target.value)}
                    />
                  </div>

                  <p className="pedido-resultados" aria-live="polite">
                    {productosVisibles.length} productos encontrados
                  </p>

                  {productosVisibles.length === 0 ? (
                    <div className="pedido-estado-vacio">
                      <span className="estado-icono">⌕</span>

                      <h3>No se encontraron productos</h3>

                      <p>Prueba con otro nombre de producto.</p>

                      {busqueda && (
                        <button
                          type="button"
                          className="btn-secondary"
                          onClick={() => setBusqueda('')}
                        >
                          Limpiar búsqueda
                        </button>
                      )}
                    </div>

                  ) : (
                    <div className="productos-grid">
                      {productosVisibles.map(producto => (
                        <ProductoCatalogoCard key={producto.idProducto}
                          producto={producto}
                          seleccionado={carrito.find(item => item.idProducto === producto.idProducto)}
                          deshabilitado={formularioBloqueado} agregar={agregarProducto} />
                      ))}
                    </div>
                  )}
                </section>

  );
}
