import React from "react";
import { EstadoVacio } from "./DashboardComponentes";

import DashboardFiltrosPedidos from "./DashboardFiltrosPedidos";
import DashboardPaginacion from "./DashboardPaginacion";
import DashboardTablaPedidos from "./DashboardTablaPedidos";

export default function DashboardHistorial({ pedidos, pedidosCargados, cargando, pedidosVisibles, pedidosFiltrados, busqueda, setBusqueda, filtroEstado, setFiltroEstado, limpiarFiltros, cargar, setSeleccionado, inicio, paginaActual, totalPaginas, setPagina }) {
  const valorPedidos = valor => pedidosCargados ? String(valor) : "—";
  return <>        {/* TABLA DE PEDIDOS */}

        <section className="card recent-card">
          <div className="card-title-row">
            <div>
              <h3>Historial de pedidos</h3>

              <p>
                Busca y consulta los detalles de cada pedido.
              </p>
            </div>

            <span className="table-count">
              {valorPedidos(pedidos.length)} pedidos
            </span>
          </div>

          <DashboardFiltrosPedidos busqueda={busqueda} setBusqueda={setBusqueda}
            filtroEstado={filtroEstado} setFiltroEstado={setFiltroEstado}
            setPagina={setPagina} limpiarFiltros={limpiarFiltros} />
          {/* CONTENIDO DE LA TABLA */}

          {!pedidosCargados && cargando ? (
            <EstadoVacio
              titulo="Cargando historial"
              descripcion="Consultando los pedidos registrados."
              icono="reloj"
            >
              <span className="dashboard-spinner" />
            </EstadoVacio>

          ) : !pedidosCargados ? (
            <EstadoVacio
              titulo="Historial no disponible"
              descripcion="No se pudo obtener la información."
              icono="alerta"
            >
              <button
                type="button"
                className="dashboard-secondary-button"
                onClick={cargar}
              >
                Volver a intentar
              </button>
            </EstadoVacio>

          ) : pedidosVisibles.length === 0 ? (
            <EstadoVacio
              titulo={
                pedidos.length === 0
                  ? "Todavía no hay pedidos"
                  : "No se encontraron resultados"
              }
              descripcion={
                pedidos.length === 0
                  ? "Los pedidos registrados aparecerán aquí."
                  : "Prueba con otro término o cambia los filtros."
              }
              icono="buscar"
            >
              {(busqueda ||
                filtroEstado !== "todos") && (
                <button
                  type="button"
                  className="dashboard-secondary-button"
                  onClick={limpiarFiltros}
                >
                  Limpiar filtros
                </button>
              )}
            </EstadoVacio>

          ) : (
            <>
              <DashboardTablaPedidos pedidos={pedidosVisibles} setSeleccionado={setSeleccionado} />
              <DashboardPaginacion inicio={inicio} paginaActual={paginaActual} totalPaginas={totalPaginas} setPagina={setPagina} totalFiltrados={pedidosFiltrados.length} />
</>
          )}
        </section>

  </>;
}
