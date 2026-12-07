import React from "react";

import "./Dashboard.css";

import Topbar from "../../components/layout/Topbar";


import { useAuth } from "../../context/AuthContext";
import usePedidosStream from "../../hooks/usePedidosStream";
import { EstadoVacio } from "./DashboardComponentes";
import ModalPedido from "./DashboardModalPedido";
import DashboardGrafico from "./DashboardGrafico";
import DashboardPedidosActivos from "./DashboardPedidosActivos";
import DashboardHistorial from "./DashboardPedidosHistorial";
import { DashboardEncabezado, DashboardErrores, DashboardEstadisticas } from "./DashboardCabecera";

import useDashboardCarga from "./useDashboardCarga";
import useDashboardResumen from "./useDashboardResumen";

// ==========================================
// COMPONENTE PRINCIPAL
// ==========================================

function Dashboard() {
  const { usuario } = useAuth();

  const rol = String(usuario?.rol || "")
    .trim()
    .toUpperCase()
    .replace(/^ROLE_/, "");

  const puedeVerVentas = [
    "ADMIN",
    "ADMINISTRADOR",
    "CAJERO"
  ].includes(rol);

  const puedeVerPedidos = puedeVerVentas;
  usePedidosStream(puedeVerPedidos);

  const {
    pedidos, ventas, seleccionado, setSeleccionado, cargando,
    errorPedidos, errorVentas, errorClientes, pedidosCargados, ventasCargadas,
    ultimaActualizacion, busqueda, setBusqueda, filtroEstado, setFiltroEstado,
    pagina, setPagina, mostrarTodosActivos, setMostrarTodosActivos, hoy,
    cargar, cerrarModal,
  } = useDashboardCarga({ puedeVerPedidos, puedeVerVentas });

  const resumen = useDashboardResumen({
    pedidos, ventas, hoy, busqueda, filtroEstado, pagina, setBusqueda,
    setFiltroEstado, setPagina, puedeVerVentas, pedidosCargados, ventasCargadas,
    errorPedidos, errorVentas, mostrarTodosActivos,
  });
  const {
    activos, activosVisibles,
    ventasPorDia, totalSemana, pedidosFiltrados,
    pedidosVisibles, totalPaginas, paginaActual, inicio, limpiarFiltros, stats,
  } = resumen;
  // CONTROL DE ACCESO
  // ==========================================

  if (!puedeVerPedidos) {
    return (
      <main className="main-content dashboard-main">
        <Topbar titulo="Dashboard" />

        <EstadoVacio
          titulo="Acceso no disponible"
          descripcion="Tu rol no tiene permisos para consultar este módulo."
          icono="alerta"
        />
      </main>
    );
  }

  // ==========================================
  // INTERFAZ PRINCIPAL
  // ==========================================

  return (
    <main className="main-content dashboard-main">

      <div inert={seleccionado ? true : undefined}>

        <Topbar titulo="Dashboard" />

        <DashboardEncabezado puedeVerVentas={puedeVerVentas} cargando={cargando}
          errores={{ pedidos: errorPedidos, ventas: errorVentas, clientes: errorClientes }}
          ultimaActualizacion={ultimaActualizacion} cargar={cargar} />
        <DashboardErrores errores={{ pedidos: errorPedidos, ventas: errorVentas, clientes: errorClientes }}
          cargar={cargar} cargando={cargando} />
        <DashboardEstadisticas stats={stats} cargando={cargando} />
        {/* GRÁFICO Y PEDIDOS ACTIVOS */}

        <section
          className={`content-grid ${
            !puedeVerVentas ? "single-column" : ""
          }`}
        >

          <DashboardGrafico puedeVerVentas={puedeVerVentas} ventasCargadas={ventasCargadas} cargando={cargando} totalSemana={totalSemana} ventasPorDia={ventasPorDia} />

          <DashboardPedidosActivos pedidosCargados={pedidosCargados} cargando={cargando}
            activos={activos} activosVisibles={activosVisibles}
            mostrarTodosActivos={mostrarTodosActivos} setMostrarTodosActivos={setMostrarTodosActivos}
            seleccionar={setSeleccionado} />        </section>

        <DashboardHistorial pedidos={pedidos} pedidosCargados={pedidosCargados}
          cargando={cargando} pedidosVisibles={pedidosVisibles} pedidosFiltrados={pedidosFiltrados}
          busqueda={busqueda} setBusqueda={setBusqueda} filtroEstado={filtroEstado}
          setFiltroEstado={setFiltroEstado} limpiarFiltros={limpiarFiltros} cargar={cargar}
          setSeleccionado={setSeleccionado} inicio={inicio} paginaActual={paginaActual}
          totalPaginas={totalPaginas} setPagina={setPagina} />
        {/* AYUDA */}

        <footer className="dashboard-footer">
          <span>
            FOCARELA · Sistema de gestión
          </span>

          <span>
            Actualización automática cada 60 segundos.
            Horario de Perú.
          </span>
        </footer>
      </div>

      {/* MODAL */}

      {seleccionado && (
        <ModalPedido
          pedido={
            pedidos.find(
              pedido =>
                pedido.idPedido === seleccionado.idPedido
            ) || seleccionado
          }
          cerrar={cerrarModal}
        />
      )}
    </main>
  );
}

export default Dashboard;
