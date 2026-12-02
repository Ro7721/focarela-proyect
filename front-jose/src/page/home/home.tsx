import React, { useEffect, useState } from "react";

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

export default function Home() {
  const { usuario, autenticado } = useAuth();
  const [categoria, setCategoria] = useState("todos");
  const [productos, setProductos] = useState<Producto[]>([]);
  const [categorias, setCategorias] = useState<Array<{ idCategoria: string; nombre: string }>>([]);
  const [catalogoError, setCatalogoError] = useState("");
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [checkoutAbierto, setCheckoutAbierto] = useState(false);
  const [pedidoConfirmado, setPedidoConfirmado] = useState(false);
  const [ultimoPedido, setUltimoPedido] = useState<any>(null);
  const [misPedidosAbierto, setMisPedidosAbierto] = useState(false);

  useEffect(() => {
    async function cargarCatalogo() {
      try {
        const [data, categories] = await Promise.all([listarProductos(), listarCategorias()]);
        if (Array.isArray(data) && Array.isArray(categories)) {
          setCategorias(categories);
          const prodsMapeados: Producto[] = data
            .filter((p: any) => p.estado)
            .map((p: any) => ({
              id: p.idProducto,
              nombre: p.nombre,
              descripcion: p.descripcion || "",
              precio: Number(p.precio || 0),
              imagen: p.imagen || "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80",
              categoria: p.idCategoria || p.categoria?.idCategoria || "",
            }));
          setProductos(prodsMapeados);
          setCatalogoError("");
        }
      } catch (e: any) {
        setProductos([]);
        setCatalogoError(e.message || "No se pudo cargar el catálogo desde el servidor.");
      }
    }
    cargarCatalogo();
  }, []);

  const productosFiltrados = productos.filter((p) => {
    if (categoria === "todos") return true;
    return p.categoria === categoria;
  });

  const agregarProducto = (producto: Producto) => {
    const tamano = "Estándar";
    const precioFinal = producto.precio;
    const itemExistente = carrito.find(
      (item) => item.id === producto.id
    );

    if (itemExistente) {
      setCarrito(
        carrito.map((item) =>
          item.id === producto.id
            ? { ...item, cantidad: item.cantidad + 1 }
            : item
        )
      );
    } else {
      setCarrito([
        ...carrito,
        {
          id: producto.id,
          nombre: producto.nombre,
          precio: precioFinal,
          imagen: producto.imagen,
          cantidad: 1,
          tamano: tamano,
        },
      ]);
    }
  };

  const handleConfirmarPedido = async (datos: any) => {
    if (!autenticado || !usuario?.idUsuario) throw new Error("Inicia sesión con una cuenta autorizada para registrar pedidos.");
    if (!carrito.length || carrito.some(item => !productos.some(p => String(p.id) === String(item.id)))) throw new Error("El carrito contiene productos que ya no están disponibles.");
    const total = carrito.reduce((suma, item) => suma + item.precio * item.cantidad, 0);
    let idClienteDb = "";
    const clientesDb = await listarClientes();
    const cliExistente = (clientesDb || []).find((c: any) => c.telefono === datos.telefono);
    if (cliExistente?.idCliente) idClienteDb = cliExistente.idCliente;
    else {
      const nuevoCli = await crearCliente({ nombre: datos.cliente, telefono: datos.telefono, correo: datos.correo || undefined, direccion: datos.direccion });
      idClienteDb = nuevoCli?.idCliente;
    }
    if (!idClienteDb) throw new Error("El backend no devolvió el identificador del cliente.");
    const pedido = await crearPedido({
      idCliente: idClienteDb,
      idUsuario: usuario.idUsuario,
      estado: "Pendiente",
      detalles: carrito.map(item => ({ idProducto: String(item.id), cantidad: item.cantidad })),
    });
    if (!pedido?.idPedido) throw new Error(pedido?.listMessage?.join(" ") || "El backend no confirmó el pedido.");
    setUltimoPedido({ ...pedido, total, fecha: pedido.fecha || new Date().toISOString() });
    setCheckoutAbierto(false);
    setPedidoConfirmado(true);
  };

  return (
    <div className="bg-gray-100 min-h-screen">
      <Hero
        cantidad={carrito.length}
        abrirCarrito={() => setCarritoAbierto(true)}
        abrirPedidos={() => setMisPedidosAbierto(true)}
      />

      <CategoryFilter
        categoria={categoria}
        setCategoria={setCategoria}
        categorias={categorias}
      />

      <ProductGrid
        productos={productosFiltrados}
        agregarProducto={agregarProducto}
      />
      {catalogoError && <div role="alert" className="catalog-error">{catalogoError}</div>}

      <Footer />

      <CartDrawer
        abierto={carritoAbierto}
        cerrar={() => setCarritoAbierto(false)}
        carrito={carrito}
        irAPagar={() => {
          setCarritoAbierto(false);
          setCheckoutAbierto(true);
        }}
      />

      <CheckoutModal
        abierto={checkoutAbierto}
        cerrar={() => setCheckoutAbierto(false)}
        carrito={carrito}
        confirmar={handleConfirmarPedido}
      />

      <OrderSuccess
        abierto={pedidoConfirmado}
        pedido={ultimoPedido}
        cerrar={() => {
          setPedidoConfirmado(false);
          setCarrito([]);
        }}
      />

      <OrdersModal
        abierto={misPedidosAbierto}
        cerrar={() => setMisPedidosAbierto(false)}
      />
    </div>
  );
}
