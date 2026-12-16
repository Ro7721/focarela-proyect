import React, { useEffect, useMemo, useRef, useState } from "react";

import Hero from "./components/Hero";
import CategoryFilter from "./components/CategoryFilter";
import ProductGrid from "./components/ProductGrid";
import Footer from "./components/Footer";

import CartDrawer from "./components/CartDrawer";
import CheckoutModal from "./components/CheckoutModal";
import OrderSuccess from "./components/OrderSuccessModal";
import OrderTrackingModal from "./components/OrderTrackingModal";
import { guardarSeguimientoReciente } from "./seguimientoPedido";
import { listarProductos } from "../../services/api/producto/apiproducto";
import { listarCategorias } from "../../services/api/categoriap/apicategoriap";
import { crearPedidoPublico } from "../../services/api/pedido/apipedido";
import { getErrorMessage } from "../../utils/errors";
import "./tienda-responsive.css";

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
  nombre: string;
  telefono: string;
  direccion: string;
  tipoEntrega: string;
}

function crearClaveIdempotencia(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  const bytes = new Uint8Array(16);
  crypto.getRandomValues(bytes);
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, "0")).join("");
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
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
  const [seguimientoAbierto, setSeguimientoAbierto] = useState(false);
  const claveEnvio = useRef<{ contenido: string; clave: string } | null>(null);

  const datosRestaurant = useMemo(() => ({
    "@context": "https://schema.org",
    "@type": "Restaurant",
    "@id": `${window.location.origin}/#restaurant`,
    name: "Focarela",
    url: `${window.location.origin}/`,
    logo: `${window.location.origin}/logo-focarela.png`,
    servesCuisine: ["Pizza", "Italiana"],
    areaServed: { "@type": "City", name: "Abancay" },
    address: {
      "@type": "PostalAddress",
      addressLocality: "Abancay",
      addressCountry: "PE",
    },
    openingHours: "Mo-Su 12:00-23:00",
    menu: `${window.location.origin}/#menu`,
  }), []);

  const datosMenu = useMemo(() => {
    const secciones = categorias.map(categoriaMenu => ({
      "@type": "MenuSection",
      name: categoriaMenu.nombre,
      hasMenuItem: productos
        .filter(producto => producto.categoria === categoriaMenu.idCategoria)
        .map(producto => ({
          "@type": "MenuItem",
          name: producto.nombre,
          description: producto.descripcion,
          offers: {
            "@type": "Offer",
            price: producto.precio.toFixed(2),
            priceCurrency: "PEN",
            availability: "https://schema.org/InStock",
          },
        })),
    })).filter(seccion => seccion.hasMenuItem.length > 0);
    const sinCategoria = productos.filter(producto =>
      !categorias.some(categoriaMenu => producto.categoria === categoriaMenu.idCategoria));
    if (sinCategoria.length) {
      secciones.push({
        "@type": "MenuSection",
        name: "Otros productos",
        hasMenuItem: sinCategoria.map(producto => ({
          "@type": "MenuItem",
          name: producto.nombre,
          description: producto.descripcion,
          offers: {
            "@type": "Offer",
            price: producto.precio.toFixed(2),
            priceCurrency: "PEN",
            availability: "https://schema.org/InStock",
          },
        })),
      });
    }
    return { "@context": "https://schema.org", "@type": "Menu", name: "Menú Focarela", hasMenuSection: secciones };
  }, [categorias, productos]);

  useEffect(() => {
    let canonical = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.rel = 'canonical';
      document.head.appendChild(canonical);
    }
    canonical.href = `${window.location.origin}/`;
    return () => canonical.remove();
  }, []);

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
    if (!carrito.length) {
      throw new Error("Agrega al menos un producto antes de confirmar.");
    }
    if (carrito.some(item => !productos.some(p => String(p.id) === String(item.id)))) {
      throw new Error("El carrito contiene productos que ya no están disponibles. Actualiza el menú.");
    }

    const cuerpo = {
      nombre: datos.nombre.trim(),
      telefono: datos.telefono.trim(),
      tipoEntrega: datos.tipoEntrega,
      ...(datos.tipoEntrega === "DELIVERY" ? { direccion: datos.direccion.trim() } : {}),
      detalles: carrito.map(item => ({
        idProducto: String(item.id),
        cantidad: item.cantidad,
      })),
      sitioWeb: "",
    };
    const contenido = JSON.stringify(cuerpo);
    if (!claveEnvio.current || claveEnvio.current.contenido !== contenido) {
      claveEnvio.current = { contenido, clave: crearClaveIdempotencia() };
    }
    const pedido = await crearPedidoPublico(cuerpo, claveEnvio.current.clave);

    if (!pedido?.codigo) {
      throw new Error(
        (pedido?.listMessage || []).join(" ") || "El servidor no confirmó el pedido."
      );
    }

    const totalServidor = Number(pedido.total);
    try {
      guardarSeguimientoReciente({ numOrden: Number(pedido.numOrden), telefono: datos.telefono.trim() });
    } catch {
      // El seguimiento manual sigue disponible si el navegador bloquea el almacenamiento.
    }
    const confirmacion = { ...pedido };
    delete confirmacion.codigo;
    setUltimoPedido({
      ...confirmacion,
      total: Number.isFinite(totalServidor) ? totalServidor : 0,
      tipoEntrega: datos.tipoEntrega,
    });
    claveEnvio.current = null;
    setCheckoutAbierto(false);
    setCarrito([]);
    setPedidoConfirmado(true);
  };

  return (
    <div className="storefront bg-gray-100 min-h-screen">
      <script type="application/ld+json" dangerouslySetInnerHTML={{
        __html: JSON.stringify(datosRestaurant).replace(/</g, "\\u003c"),
      }} />
      {!cargandoCatalogo && productos.length > 0 && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{
          __html: JSON.stringify(datosMenu).replace(/</g, "\\u003c"),
        }} />
      )}
      <Hero
        cantidad={unidades}
        abrirCarrito={() => setCarritoAbierto(true)}
        abrirSeguimiento={() => setSeguimientoAbierto(true)}
        irAlMenu={irAlMenu}
      />

      <main id="contenido-principal">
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
      </main>

      <Footer />

      {unidades > 0 && (
        <button
          type="button"
          className="store-floating-cart"
          onClick={() => setCarritoAbierto(true)}
          aria-label={`Abrir carrito, ${unidades} ${unidades === 1 ? "producto" : "productos"}`}
          title="Abrir carrito"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" width="24" height="24" fill="currentColor">
            <path d="M7 18a2 2 0 1 0 0 4 2 2 0 0 0 0-4Zm10 0a2 2 0 1 0 0 4 2 2 0 0 0 0-4ZM6.2 6l.7 3h10.8l1.4-5H5.7L5.3 2H2v2h1.7l2.1 10.1A2.5 2.5 0 0 0 8.2 16H19v-2H8.2a.5.5 0 0 1-.5-.4L7.5 11h11.7l2-7H6.1L6 3.5 6.2 6Z" />
          </svg>
          <span>{unidades}</span>
        </button>
      )}

      <CartDrawer
        abierto={carritoAbierto}
        cerrar={() => setCarritoAbierto(false)}
        carrito={carrito}
        total={total}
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
        confirmar={handleConfirmarPedido}
      />

      <OrderSuccess
        abierto={pedidoConfirmado}
        pedido={ultimoPedido}
        cerrar={() => setPedidoConfirmado(false)}
      />

      <OrderTrackingModal
        abierto={seguimientoAbierto}
        cerrar={() => setSeguimientoAbierto(false)}
      />
    </div>
  );
}
