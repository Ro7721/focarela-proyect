import { useCallback, useEffect, useRef, useState } from "react";
import { fechaLima } from "./dashboardUtils";
import { consultarDashboard } from "./dashboardServicio";

export default function useDashboardCarga({ puedeVerPedidos, puedeVerVentas }) {
  const [pedidos, setPedidos] = useState([]);
  const [ventas, setVentas] = useState([]);

  const [seleccionado, setSeleccionado] =
    useState(null);

  const [cargando, setCargando] =
    useState(true);

  const [errorPedidos, setErrorPedidos] =
    useState("");

  const [errorVentas, setErrorVentas] =
    useState("");

  const [errorClientes, setErrorClientes] =
    useState("");

  const [pedidosCargados, setPedidosCargados] =
    useState(false);

  const [ventasCargadas, setVentasCargadas] =
    useState(false);

  const [ultimaActualizacion, setUltimaActualizacion] =
    useState(null);

  const [busqueda, setBusqueda] =
    useState("");

  const [filtroEstado, setFiltroEstado] =
    useState("todos");

  const [pagina, setPagina] =
    useState(1);

  const [mostrarTodosActivos, setMostrarTodosActivos] =
    useState(false);

  const [hoy, setHoy] =
    useState(fechaLima);

  const solicitudRef = useRef(0);

  const cerrarModal = useCallback(() => {
    setSeleccionado(null);
  }, []);

  // ==========================================
  // CARGA DE DATOS
  // ==========================================

  const cargar = useCallback(async () => {
    if (!puedeVerPedidos) return;

    const solicitud = ++solicitudRef.current;

    setCargando(true);
    setHoy(fechaLima());

    try {
      const resultado = await consultarDashboard(puedeVerVentas);
      if (solicitud !== solicitudRef.current) return;
      if (resultado.errorClientes) setErrorClientes(resultado.errorClientes);
      else setErrorClientes('');
      if (resultado.pedidos) {
        setPedidos(resultado.pedidos); setPedidosCargados(true);
      }
      setErrorPedidos(resultado.errorPedidos);
      if (resultado.ventas) {
        setVentas(resultado.ventas); setVentasCargadas(puedeVerVentas);
      }
      setErrorVentas(resultado.errorVentas);

      setUltimaActualizacion(new Date());

    } finally {
      if (solicitud === solicitudRef.current) {
        setCargando(false);
      }
    }

  }, [puedeVerPedidos, puedeVerVentas]);

  // ==========================================
  // ACTUALIZACIÓN AUTOMÁTICA
  // ==========================================

  useEffect(() => {
    if (!puedeVerPedidos) return;

    cargar();

    const actualizar = () => {
      if (!document.hidden) {
        cargar();
      }
    };

    window.addEventListener(
      "focarela:pedidos-actualizados",
      actualizar
    );

    const intervalo = window.setInterval(
      actualizar,
      300000
    );

    return () => {
      solicitudRef.current += 1;

      window.clearInterval(intervalo);

      window.removeEventListener(
        "focarela:pedidos-actualizados",
        actualizar
      );
    };

  }, [cargar, puedeVerPedidos]);


  return {
    pedidos, ventas, seleccionado, setSeleccionado, cargando,
    errorPedidos, errorVentas, errorClientes, pedidosCargados, ventasCargadas,
    ultimaActualizacion, busqueda, setBusqueda, filtroEstado, setFiltroEstado,
    pagina, setPagina, mostrarTodosActivos, setMostrarTodosActivos, hoy,
    cargar, cerrarModal,
  };
}
