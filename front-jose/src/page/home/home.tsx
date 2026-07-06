import React, { useState } from "react";

import Hero from "./components/Hero";
import CategoryFilter from "./components/CategoryFilter";
import ProductGrid from "./components/ProductGrid";
import Footer from "./components/Footer";

import CartDrawer from "./components/CartDrawer";

import CheckoutModal from "./components/CheckoutModal";
import OrderSuccess from "./components/OrderSuccessModal";
import OrdersModal from "./components/OrdersModal";

export interface Producto {
  id: number;
  nombre: string;
  descripcion: string;
  precio: number;
  imagen: string;
  categoria: string;
}

export interface ItemCarrito {
  id: number;
  nombre: string;
  precio: number;
  imagen: string;
  cantidad: number;
  tamano: string;
}

export default function Home() {

  const [categoria, setCategoria] = useState("pizzas");

  const [carrito, setCarrito] = useState<ItemCarrito[]>([]);

  const [carritoAbierto, setCarritoAbierto] = useState(false);

  const [checkoutAbierto, setCheckoutAbierto] = useState(false);

  const [pedidoConfirmado, setPedidoConfirmado] = useState(false);

  const [misPedidosAbierto, setMisPedidosAbierto] = useState(false);

  const productos: Producto[] = [

    {
      id:1,
      nombre:"Americana",
      descripcion:"Jamón, queso mozzarella, salsa pomodoro",
      precio:32,
      imagen:"https://images.unsplash.com/photo-1513104890138-7c749659a591?w=600&q=80",
      categoria:"pizzas"
    },

    {
      id:2,
      nombre:"Pepperoni",
      descripcion:"Doble pepperoni y queso",
      precio:38,
      imagen:"https://images.unsplash.com/photo-1628840042765-356cda07504e?w=600&q=80",
      categoria:"pizzas"
    },

    {
      id:3,
      nombre:"Hawaiana",
      descripcion:"Jamón, piña y mozzarella",
      precio:35,
      imagen:"https://images.unsplash.com/photo-1594007654729-407eedc4be65?w=600&q=80",
      categoria:"pizzas"
    },

    {
      id:4,
      nombre:"Suprema",
      descripcion:"Carne, pollo y champiñones",
      precio:45,
      imagen:"https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=600&q=80",
      categoria:"especiales"
    },

    {
      id:5,
      nombre:"Cuatro Quesos",
      descripcion:"Mozzarella, cheddar y parmesano",
      precio:42,
      imagen:"https://images.unsplash.com/photo-1548365328-9f547fb0953b?w=600&q=80",
      categoria:"especiales"
    },

    {
      id:6,
      nombre:"Calzone Italiano",
      descripcion:"Jamón y queso",
      precio:30,
      imagen:"https://images.unsplash.com/photo-1590534247854-e97d5e3feef8?w=600&q=80",
      categoria:"calzones"
    },

    {
      id:7,
      nombre:"Coca Cola 1L",
      descripcion:"Gaseosa",
      precio:10,
      imagen:"https://images.unsplash.com/photo-1554866585-cd94860890b7?w=600&q=80",
      categoria:"bebidas"
    },

    {
      id:8,
      nombre:"Inca Kola 1L",
      descripcion:"Gaseosa",
      precio:10,
      imagen:"https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=600&q=80",
      categoria:"bebidas"
    },

    {
      id:9,
      nombre:"Agua",
      descripcion:"600 ml",
      precio:4,
      imagen:"https://images.unsplash.com/photo-1560023907-5f339617ea30?w=600&q=80",
      categoria:"bebidas"
    }

  ];

  const productosFiltrados = productos.filter(

    (p)=>p.categoria===categoria

  );

  const agregarProducto = (
    producto: Producto,
    tamano: string,
    precioFinal: number
  ) => {

    const existe = carrito.find(
      (item) => item.id === producto.id && item.tamano === tamano
    );

    if (existe) {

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
      productos={productosFiltrados}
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
      confirmar={() => {
        setCheckoutAbierto(false);
        setPedidoConfirmado(true);
      }}
    />

    <OrderSuccess
      abierto={pedidoConfirmado}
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