import React, { useEffect, useState } from "react";

import Hero from "./components/Hero";
import CategoryFilter from "./components/CategoryFilter";
import ProductGrid from "./components/ProductGrid";
import Footer from "./components/Footer";

import CartDrawer from "./components/CartDrawer";

import CheckoutModal from "./components/CheckoutModal";
import OrderSuccess from "./components/OrderSuccessModal";
import OrdersModal from "./components/OrdersModal";
import { guardarPedidoWeb } from "../../services/pedidosWeb";
import { listarProductos } from "../../api/producto/apiproducto";
import { crearCliente, listarClientes } from "../../api/cliente/apicliente";
import { crearPedido } from "../../api/pedido/apipedido";
import { listarUsuarios } from "../../api/usuario/apiusuario";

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

const productosDefault: Producto[] = [
  {
    id: "1",
    nombre: "Americana",
    descripcion: "Jamón, queso mozzarella, salsa pomodoro",
    precio: 32,
    imagen: "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80",
    categoria: "pizzas"
  },
  {
    id: "2",
    nombre: "Pepperoni",
    descripcion: "Doble pepperoni y queso",
    precio: 38,
    imagen: "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&q=80",
    categoria: "pizzas"
  },
  {
    id: "3",
    nombre: "Hawaiana",
    descripcion: "Jamón, piña y mozzarella",
    precio: 35,
    imagen: "https://images.unsplash.com/photo-1594007654729-407eedc4be65?w=600&q=80",
    categoria: "pizzas"
  },
  {
    id: "4",
    nombre: "Suprema",
    descripcion: "Carne, pollo y champiñones",
    precio: 45,
    imagen: "https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=600&q=80",
    categoria: "especiales"
  },
  {
    id: "5",
    nombre: "Cuatro Quesos",
    descripcion: "Mozzarella, cheddar y parmesano",
    precio: 42,
    imagen: "https://images.unsplash.com/photo-1548365328-9f547fb0953b?w=600&q=80",
    categoria: "especiales"
  },
  {
    id: "6",
    nombre: "Calzone Italiano",
    descripcion: "Jamón y queso",
    precio: 30,
    imagen: "https://images.unsplash.com/photo-1590534247854-e97d5e3feef8?w=600&q=80",
    categoria: "calzones"
  },
  {
    id: "7",
    nombre: "Coca Cola 1L",
    descripcion: "Gaseosa helada",
    precio: 10,
    imagen: "https://images.unsplash.com/photo-1554866585-cd94860890b7?w=600&q=80",
    categoria: "bebidas"
  },
  {
    id: "8",
    nombre: "Inca Kola 1L",
    descripcion: "Gaseosa helada",
    precio: 10,
    imagen: "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600&q=80",
    categoria: "bebidas"
  },
  {
    id: "9",
    nombre: "Agua Mineral",
    descripcion: "600 ml sin gas",
    precio: 4,
    imagen: "https://images.unsplash.com/photo-1560023907-5f339617ea30?w=600&q=80",
    categoria: "bebidas"
  }
];

export default function Home() {
  const [categoria, setCategoria] = useState("pizzas");
  const [productos, setProductos] = useState<Producto[]>(productosDefault);
  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);
  const [carritoAbierto, setCarritoAbierto] = useState(false);
  const [checkoutAbierto, setCheckoutAbierto] = useState(false);
  const [pedidoConfirmado, setPedidoConfirmado] = useState(false);
  const [ultimoPedido, setUltimoPedido] = useState<any>(null);
  const [misPedidosAbierto, setMisPedidosAbierto] = useState(false);

  useEffect(() => {
    async function cargarCatalogo() {
      try {
        const data = await listarProductos();
        if (Array.isArray(data) && data.length > 0) {
          const prodsMapeados: Producto[] = data
            .filter((p: any) => p.estado)
            .map((p: any) => ({
              id: p.idProducto,
              nombre: p.nombre,
              descripcion: p.descripcion || "",
              precio: Number(p.precio || 0),
              imagen: p.imagen || "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80",
              categoria: (p.categoria?.nombre || "pizzas").toLowerCase(),
            }));
          if (prodsMapeados.length > 0) {
            setProductos(prodsMapeados);
          }
        }
      } catch (e) {
        console.warn("Usando catálogo por defecto:", e);
      }
    }
    cargarCatalogo();
  }, []);

  const productosFiltrados = productos.filter((p) => {
    if (categoria === "todos") return true;
    const catProd = (p.categoria || "").toLowerCase();
    const catSel = categoria.toLowerCase();
    return catProd.includes(catSel) || catSel.includes(catProd);
  });

  const agregarProducto = (producto: Producto, tamano: string = "Mediana") => {
    let multiplicador = 1;
    if (tamano === "Grande") multiplicador = 1.25;
    if (tamano === "Familiar") multiplicador = 1.5;

    const precioFinal = Number((producto.precio * multiplicador).toFixed(2));
    const itemExistente = carrito.find(
      (item) => item.id === producto.id && item.tamano === tamano
    );

    if (itemExistente) {
      setCarrito(
        carrito.map((item) =>
          item.id === producto.id && item.tamano === tamano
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
    const total = carrito.reduce((suma, item) => suma + item.precio * item.cantidad, 0);

    // 1. Guardar localmente para seguimiento de cliente
    const pedidoLocal = guardarPedidoWeb({
      ...datos,
      total,
      detalles: carrito.map((item) => ({
        idProducto: item.id,
        productoNombre: item.nombre,
        tamano: item.tamano,
        precioUnitario: item.precio,
        cantidad: item.cantidad,
        subtotal: item.precio * item.cantidad,
      })),
    });

    // 2. Persistir en la base de datos MySQL (crear cliente y crear pedido)
    try {
      let idClienteDb = "";
      const clientesDb = await listarClientes().catch(() => []);
      const cliExistente = (clientesDb || []).find(
        (c: any) => c.telefono === datos.telefono || (datos.nombre && c.nombre === datos.nombre)
      );

      if (cliExistente && cliExistente.idCliente) {
        idClienteDb = cliExistente.idCliente;
      } else {
        const nuevoCli = await crearCliente({
          nombre: datos.nombre || "Cliente Web",
          telefono: datos.telefono || "999999999",
          correo: datos.correo || "web@focarela.com",
          direccion: datos.direccion || "Abancay",
        });
        idClienteDb = nuevoCli.idCliente;
      }

      const usuariosDb = await listarUsuarios().catch(() => []);
      const idUsuarioDb = usuariosDb && usuariosDb[0] ? usuariosDb[0].idUsuario : "1";

      await crearPedido({
        idCliente: idClienteDb,
        idUsuario: idUsuarioDb,
        estado: "Pendiente",
        detalles: carrito.map((item) => ({
          idProducto: String(item.id),
          cantidad: item.cantidad,
        })),
      });
    } catch (errDb) {
      console.warn("Pedido guardado localmente, sincronización backend:", errDb);
    }

    setUltimoPedido(pedidoLocal);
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
      />

      <ProductGrid
        productos={productosFiltrados.length > 0 ? productosFiltrados : productos}
        agregarProducto={agregarProducto}
      />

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
