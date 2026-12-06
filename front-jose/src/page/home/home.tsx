import React, { useEffect, useMemo, useState } from "react";

import Hero from "./components/Hero";
import CategoryFilter from "./components/CategoryFilter";
import ProductGrid from "./components/ProductGrid";
import Footer from "./components/Footer";

import CartDrawer from "./components/CartDrawer";
import CheckoutModal from "./components/CheckoutModal";
import OrderSuccess from "./components/OrderSuccessModal";
import OrdersModal from "./components/OrdersModal";
import { listarProductos } from "../../api/producto/apiproducto";
import { listarCategorias } from "../../api/categoriap/apicategoriap";
import { crearCliente, listarClientes } from "../../api/cliente/apicliente";
import { crearPedido } from "../../api/pedido/apipedido";
import { useAuth } from "../../context/AuthContext";
import { getErrorMessage } from "../../utils/errors";

const CARRITO_KEY = "focarela_carrito";

export interface Producto {
  id: string | number;
  nombre: string;
  descripcion: string;
  precio: number;
  imagen: string;
  categoria: string;
}

export interface ItemCarrito {
  id: string | number;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
  tamano: string;
}

export interface CheckoutDatos {
  cliente: string;
  telefono: string;
  correo: string;
  direccion: string;
  tipoEntrega: string;
  metodoPago: string;
}

function leerCarritoGuardado(): ItemCarrito[] {
  try {
    const guardado = JSON.parse(sessionStorage.getItem(CARRITO_KEY) || "[]");
    return Array.isArray(guardado) ? guardado : [];
  } catch {
    return [];
  }
}

export default function Home() {
  const { usuario, autenticado } = useAuth();

  const [categoria, setCategoria] = useState("todos");
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Array<{ idCategoria: string; nombre: string }>>([]);
  const [catalogoError, setCatalogoError] = useState("");
  const [cargandoCatalogo, setCargandoCatalogo] = useState(true);
  const [recarga, setRecarga] = useState(0);

  const [carrito, setCarrito] = useState<ItemCarrito[]>(leerCarritoGuardado);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [checkoutAbierto, setCheckoutAbierto] = useState(false);
  const [pedidoConfirmado, setPedidoConfirmado] = useState(false);
  const [ultimoPedido, setUltimoPedido] = useState<any>(null);
  const [misPedidosAbierto, setMisPedidosAbierto] = useState(false);

  useEffect(() => {
    let activo = true;

    async function cargarCatalogo() {
      setCargandoCatalogo(true);
      try {
        const [data, categories] = await Promise.all([listarProductos(), listarCategorias()]);
        if (!activo) return;

        if (!Array.isArray(data) || !Array.isArray(categories)) {
          throw new Error("El servidor devolvió un catálogo con un formato inesperado.");
        }

        setCategorias(categories.filter((item: any) => item?.idCategoria && item?.nombre));

        const prodsMapeados: Producto[] = data
          .filter((p: any) => p?.estado)
          .map((p: any) => ({
            id: p.idProducto,
            nombre: p.nombre || "Producto",
            descripcion: p.descripcion || "Preparado al momento con ingredientes frescos.",
            precio: Number(p.precio || 0),
            imagen:
              p.imagen ||
              "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80",
            categoria: p.idCategoria || p.categoria?.idCategoria || "",
          }));

        setProductos(prodsMapeados);
        setCatalogoError("");
      } catch (error: any) {
        if (!activo) return;
        setProductos([]);
        setCatalogoError(
          getErrorMessage(error, "No se pudo cargar el catálogo. Revisa tu conexión e inténtalo de nuevo.")
        );
      } finally {
        if (activo) setCargandoCatalogo(false);
      }
    }

    cargarCatalogo();
    return () => {
      activo = false;
    };
  }, [recarga]);

  useEffect(() => {
    try {
      sessionStorage.setItem(CARRITO_KEY, JSON.stringify(carrito));
    } catch {
      // Si el navegador bloquea el almacenamiento, el carrito sigue funcionando en memoria.
    }
  }, [carrito]);

  const productosFiltrados = useMemo(
    () =>
      categoria === "todos"
        ? productos
        : productos.filter(producto => producto.categoria === categoria),
    [productos, categoria]
  );

  const total = useMemo(
    () => carrito.reduce((suma, item) => suma + item.precio * item.cantidad, 0),
    [carrito]
  );

  const unidades = useMemo(
    () => carrito.reduce((suma, item) => suma + item.cantidad, 0),
    [carrito]
  );

  const agregarProducto = (producto: Producto) => {
    setCarrito(anterior => {
      const existente = anterior.find(item => String(item.id) === String(producto.id));
      if (existente) {
        return anterior.map(item =>
          String(item.id) === String(producto.id)
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        );
      }
      return [
        ...anterior,
        {
          id: producto.id,
          nombre: producto.nombre,
          precio: producto.precio,
          imagen: producto.imagen,
          cantidad: 1,
          tamano: "Estándar",
        },
      ];
    });
  };

  const cambiarCantidad = (id: string | number, delta: number) => {
    setCarrito(anterior =>
      anterior
        .map(item =>
          String(item.id) === String(id)
            ? { ...item, cantidad: Math.max(item.cantidad + delta, 0) }
            : item
        )
        .filter(item => item.cantidad > 0)
    );
  };

  const quitarProducto = (id: string | number) => {
    setCarrito(anterior => anterior.filter(item => String(item.id) !== String(id)));
  };

  const vaciarCarrito = () => setCarrito([]);

  const irAlMenu = () => {
    const seccion = document.getElementById("menu");
    if (seccion) seccion.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const handleConfirmarPedido = async (datos: CheckoutDatos) => {
    if (!autenticado || !usuario?.idUsuario) {
      throw new Error("Inicia sesión con una cuenta autorizada para registrar pedidos.");
    }
    if (!carrito.length) {
      throw new Error("Agrega al menos un producto antes de confirmar.");
    }
    if (carrito.some(item => !productos.some(p => String(p.id) === String(item.id)))) {
      throw new Error("El carrito contiene productos que ya no están disponibles. Actualiza el menú.");
    }

    const telefono = datos.telefono.trim();
    const clientesDb = await listarClientes();
    const cliExistente = (clientesDb || []).find(
      (cliente: any) => String(cliente.telefono || "").trim() === telefono
    );

    let idClienteDb = cliExistente?.idCliente;

    if (!idClienteDb) {
      const nuevoCliente = await crearCliente({
        nombre: datos.cliente.trim(),
        telefono,
        correo: datos.correo.trim() || undefined,
        direccion: datos.direccion.trim() || undefined,
      });
      idClienteDb = nuevoCliente?.idCliente;
    }

    if (!idClienteDb) {
      throw new Error("El servidor no devolvió el identificador del cliente.");
    }

    const pedido = await crearPedido({
      idCliente: idClienteDb,
      idUsuario: usuario.idUsuario,
      estado: "Pendiente",
      tipoEntrega: datos.tipoEntrega,
      metodoPago: datos.metodoPago,
      referencia: datos.direccion.trim() || null,
      detalles: carrito.map(item => ({
        idProducto: String(item.id),
        cantidad: item.cantidad,
      })),
    });

    if (!pedido?.idPedido) {
      throw new Error(
        (pedido?.listMessage || []).join(" ") || "El servidor no confirmó el pedido."
      );
    }

    const totalServidor = Number(pedido.total);
    setUltimoPedido({
      ...pedido,
      total: Number.isFinite(totalServidor) && totalServidor > 0 ? totalServidor : total,
      tipoEntrega: datos.tipoEntrega,
      metodoPago: datos.metodoPago,
      fecha: pedido.fecha || new Date().toISOString(),
    });
    setCheckoutAbierto(false);
    setCarrito([]);
    setPedidoConfirmado(true);
  };

  return (
    <div className="bg-gray-100 min-h-screen">
      <Hero
        cantidad={unidades}
        abrirCarrito={() => setCarritoAbierto(true)}
        abrirPedidos={() => setMisPedidosAbierto(true)}
        irAlMenu={irAlMenu}
      />

      {!autenticado && (
        <div className="store-notice" role="status">
          Para registrar un pedido se necesita una cuenta autorizada.{" "}
          <a href="#/admin/login">Inicia sesión con el personal</a> y vuelve a la tienda; tu
          carrito se conserva en esta pestaña.
        </div>
      )}

      <CategoryFilter
        categoria={categoria}
        setCategoria={setCategoria}
        categorias={categorias}
      />

      <ProductGrid
        productos={productosFiltrados}
        agregarProducto={agregarProducto}
        cargando={cargandoCatalogo}
        error={catalogoError}
        onReintentar={() => setRecarga(valor => valor + 1)}
        categoriaActiva={categoria}
        categorias={categorias}
      />

      <Footer />

      <CartDrawer
        abierto={carritoAbierto}
        cerrar={() => setCarritoAbierto(false)}
        carrito={carrito}
        total={total}
        autenticado={autenticado}
        cambiarCantidad={cambiarCantidad}
        quitarProducto={quitarProducto}
        vaciarCarrito={vaciarCarrito}
        irAPagar={() => {
          setCarritoAbierto(false);
          setCheckoutAbierto(true);
        }}
      />

      <CheckoutModal
        abierto={checkoutAbierto}
        cerrar={() => setCheckoutAbierto(false)}
        carrito={carrito}
        total={total}
        autenticado={autenticado}
        confirmar={handleConfirmarPedido}
      />

      <OrderSuccess
        abierto={pedidoConfirmado}
        pedido={ultimoPedido}
        cerrar={() => setPedidoConfirmado(false)}
      />

      <OrdersModal
        abierto={misPedidosAbierto}
        cerrar={() => setMisPedidosAbierto(false)}
      />
    </div>
  );
}
