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
import { crearPedidoPublico } from "../../api/pedido/apipedido";
import environment from "../../environment/environment";

const imagenProducto = (valor: unknown) => {
  const imagen = String(valor || "").trim();
  if (!imagen) return "/focarela.jpg";
  if (/^(data:image\/|https?:\/\/|\/)/i.test(imagen)) return imagen;
  if (/^[A-Za-z0-9+/=]+$/.test(imagen)) return `data:image/jpeg;base64,${imagen}`;
  return `${(process.env.REACT_APP_API_URL || environment.api_url || "").replace(/\/$/, "")}/${imagen.replace(/^\//, "")}`;
};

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
  const [avisoCarrito, setAvisoCarrito] = useState("");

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
              imagen: imagenProducto(p.imagen),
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
            ? { ...item, cantidad: Math.min(99, item.cantidad + 1) }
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
    setAvisoCarrito(`${producto.nombre} se agregó al carrito`);
    window.setTimeout(() => setAvisoCarrito(""), 2800);
  };

  const cambiarCantidad = (id: string | number, delta: number) => {
    setCarrito(actual => actual
      .map(item => String(item.id) === String(id) ? { ...item, cantidad: Math.min(99, item.cantidad + delta) } : item)
      .filter(item => item.cantidad > 0));
  };

  const handleConfirmarPedido = async (datos: any) => {
    if (!carrito.length || carrito.some(item => !productos.some(p => String(p.id) === String(item.id)))) throw new Error("El carrito contiene productos que ya no están disponibles.");
    const pedido = await crearPedidoPublico({
      nombre: datos.cliente,
      telefono: datos.telefono,
      correo: datos.correo || undefined,
      direccion: datos.direccion,
      referencia: datos.referencia || undefined,
      detalles: carrito.map(item => ({ idProducto: String(item.id), cantidad: item.cantidad })),
    });
    if (!pedido?.idPedido || pedido?.type === "error") throw new Error(pedido?.listMessage?.join(" ") || "El backend no confirmó el pedido.");
    setUltimoPedido({ ...pedido, fecha: pedido.fecha || new Date().toISOString() });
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
      {avisoCarrito && <div className="fixed bottom-5 left-1/2 z-50 -translate-x-1/2 rounded-xl bg-gray-900 px-5 py-3 text-sm font-semibold text-white shadow-xl" role="status" aria-live="polite">✓ {avisoCarrito} <button className="ml-3 underline" type="button" onClick={() => setCarritoAbierto(true)}>Ver carrito</button></div>}
      {catalogoError && <div role="alert" className="catalog-error">{catalogoError}</div>}

      <Footer />

      <CartDrawer
        abierto={carritoAbierto}
        cerrar={() => setCarritoAbierto(false)}
        carrito={carrito}
        aumentar={(id) => cambiarCantidad(id, 1)}
        reducir={(id) => cambiarCantidad(id, -1)}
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
