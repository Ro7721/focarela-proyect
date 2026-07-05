import React, { useState, useEffect, useRef } from 'react';
import logoFocarela from '../../assets/logo_focarela.png';
interface Pizza {
  id: number;
  name: string;
  description: string;
  image: string;
  category: string;
  price: number;
  badge?: string;
  popular?: boolean;
  glutenFree?: boolean;
  spicy?: boolean;
}

interface CartItem extends Pizza {
  qty: number;
}

interface Order {
  id: string;
  items: CartItem[];
  total: number;
  cliente: {
    nombre: string;
    dni: string;
    telefono: string;
    direccion: string;
    referencia: string;
  };
  tipoEntrega: 'Delivery' | 'Recojo';
  metodoPago: 'Yape' | 'Transferencia' | 'Efectivo';
  estado: 'Pendiente Pago' | 'Recibido' | 'En cocina' | 'En camino' | 'Entregado';
  fecha: string;
  nota?: string;
  calificacion?: number;
  comentario?: string;
}

// Datos actualizados de pizzas con URLs de imágenes reales
const pizzas: Pizza[] = [
  // Clásicas
  {
    id: 1,
    name: 'Americana',
    description: 'Jamón seleccionado, queso mozzarella fundido, salsa de tomate artesanal y orégano fresco',
    image: 'https://images.unsplash.com/photo-1595853035070-59a39fe84de3?w=400&h=300&fit=crop',
    category: 'clasicas',
    price: 32,
    popular: true
  },
  {
    id: 2,
    name: 'Hawaiana',
    description: 'Jamón ahumado, piña dulce caramelizada, queso mozzarella y toque de albahaca',
    image: 'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38?w=400&h=300&fit=crop',
    category: 'clasicas',
    price: 35
  },
  {
    id: 3,
    name: 'Pepperoni',
    description: 'Doble pepperoni importado, queso mozzarella, salsa picante y orégano',
    image: 'https://images.unsplash.com/photo-1628840042765-356cda07504e?w=400&h=300&fit=crop',
    category: 'clasicas',
    price: 38,
    popular: true
  },
  {
    id: 4,
    name: 'Margarita',
    description: 'Mozzarella di bufala, tomates cherry, albahaca fresca y aceite de oliva extra virgen',
    image: 'https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=400&h=300&fit=crop',
    category: 'clasicas',
    price: 30
  },
  {
    id: 5,
    name: 'Cuatro Quesos',
    description: 'Mozzarella, parmesano, gorgonzola y queso de cabra con miel de abeja',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&h=300&fit=crop',
    category: 'clasicas',
    price: 42
  },
  {
    id: 6,
    name: 'Napolitana',
    description: 'Anchoas, alcaparras, aceitunas negras, ajo y orégano',
    image: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=400&h=300&fit=crop',
    category: 'clasicas',
    price: 34
  },

  // Especiales
  {
    id: 7,
    name: 'Focarela Suprema',
    description: 'Jamón, pepperoni, champiñones salteados, pimientos asados y aceitunas verdes',
    image: 'https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=400&h=300&fit=crop',
    category: 'especiales',
    price: 45,
    badge: '⭐ Favorita del Chef'
  },
  {
    id: 8,
    name: 'Vegetariana',
    description: 'Pimientos, champiñones, cebolla morada, aceitunas negras y tomate fresco',
    image: 'https://images.unsplash.com/photo-1571407970349-bc81e7e96d47?w=400&h=300&fit=crop',
    category: 'especiales',
    price: 36
  },
  {
    id: 9,
    name: 'Carnívora',
    description: 'Pepperoni, jamón, tocino crocante, salchicha italiana y carne molida',
    image: 'https://images.unsplash.com/photo-1593560704563-1763e6aedb21?w=400&h=300&fit=crop',
    category: 'especiales',
    price: 48,
    popular: true
  },
  {
    id: 10,
    name: 'Marinara',
    description: 'Salsa de tomate, ajo, orégano, anchoas y aceitunas verdes',
    image: 'https://images.unsplash.com/photo-1604382354936-07c5d9983bd3?w=400&h=300&fit=crop',
    category: 'especiales',
    price: 38
  },
  {
    id: 11,
    name: 'Trufada',
    description: 'Mozzarella, champiñones, aceite de trufa, rúcula y parmesano en láminas',
    image: 'https://images.unsplash.com/photo-1593560704563-1763e6aedb21?w=400&h=300&fit=crop',
    category: 'especiales',
    price: 52
  },
  {
    id: 12,
    name: 'Pesto Genovese',
    description: 'Salsa pesto, mozzarella, tomates cherry, piñones y albahaca fresca',
    image: 'https://images.unsplash.com/photo-1513104890138-7c749659a591?w=400&h=300&fit=crop',
    category: 'especiales',
    price: 44
  },

  // Calzones
  {
    id: 13,
    name: 'Calzone Clásico',
    description: 'Jamón, queso mozzarella, tomate horneado y orégano fresco',
    image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&h=300&fit=crop',
    category: 'calzones',
    price: 28
  },
  {
    id: 14,
    name: 'Calzone Especial',
    description: 'Pepperoni, champiñones, queso y salsa especial de la casa',
    image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&h=300&fit=crop',
    category: 'calzones',
    price: 32
  },
  {
    id: 15,
    name: 'Calzone Vegetariano',
    description: 'Verduras asadas, queso y salsa de tomate con albahaca',
    image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&h=300&fit=crop',
    category: 'calzones',
    price: 30
  },
  {
    id: 16,
    name: 'Calzone Nutella',
    description: 'Nutella, plátano, fresas y crema batida - ¡Postre!',
    image: 'https://images.unsplash.com/photo-1626700051175-6818013e1d4f?w=400&h=300&fit=crop',
    category: 'calzones',
    price: 24
  },

  // Bebidas
  {
    id: 17,
    name: 'Inka Kola 1.5L',
    description: 'La bebida peruana, bien helada para acompañar tu pizza',
    image: 'https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&h=300&fit=crop',
    category: 'bebidas',
    price: 12
  },
  {
    id: 18,
    name: 'Coca Cola 1.5L',
    description: 'La clásica americana, bien fría con hielo',
    image: 'https://images.unsplash.com/photo-1554866585-cd94860890b7?w=400&h=300&fit=crop',
    category: 'bebidas',
    price: 12
  },
  {
    id: 19,
    name: 'Cerveza Artesanal',
    description: 'Rubia artesanal de Abancay 620ml - Cerveza del Valle',
    image: 'https://images.unsplash.com/photo-1566633806327-68e152aaf26d?w=400&h=300&fit=crop',
    category: 'bebidas',
    price: 18
  },
  {
    id: 20,
    name: 'Limonada Frozen',
    description: 'Limonada con hierbabuena fresca y hielo frappé',
    image: 'https://images.unsplash.com/photo-1621263764928-df1444c5e859?w=400&h=300&fit=crop',
    category: 'bebidas',
    price: 10
  },
  {
    id: 21,
    name: 'Chicha Morada',
    description: 'Chicha morada artesanal con piña y canela',
    image: 'https://images.unsplash.com/photo-1544145945-f90425340c7e?w=400&h=300&fit=crop',
    category: 'bebidas',
    price: 8
  },
  {
    id: 22,
    name: 'Vino Tinto',
    description: 'Copa de vino tinto seleccionado 180ml',
    image: 'https://images.unsplash.com/photo-1506377247377-2a5b3b417ebb?w=400&h=300&fit=crop',
    category: 'bebidas',
    price: 22
  },
];

// Combos especiales
const combos = [
  { id: 'combo1', name: 'Combo Familiar', description: '2 Pizzas Grandes + 2 Bebidas 1.5L', price: 65, items: [1, 2, 17, 18] },
  { id: 'combo2', name: 'Combo Romántico', description: '1 Pizza Especial + 1 Calzone + 1 Vino Tinto', price: 58, items: [7, 13, 22] },
  { id: 'combo3', name: 'Combo Fiesta', description: '3 Pizzas + 3 Bebidas + 1 Postre', price: 95, items: [3, 7, 9, 17, 18, 19] },
];

// Ofertas del día (descuentos)
const dailyOffers = [
  { id: 'offer1', name: '2x1 en Pizzas Clásicas', description: 'Lleva 2 pizzas clásicas por el precio de 1', discount: 50, category: 'clasicas' },
  { id: 'offer2', name: 'Delivery Gratis', description: 'En pedidos mayores a S/ 60', discount: 100, type: 'delivery' },
];

export default function Home() {
  const [selectedCategory, setSelectedCategory] = useState('clasicas');
  const [cart, setCart] = useState<CartItem[]>([]);
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [currentOrder, setCurrentOrder] = useState<Order | null>(null);
  const [showPayment, setShowPayment] = useState(false);
  const [showPromo, setShowPromo] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [orderHistory, setOrderHistory] = useState<Order[]>([]);
  const [showHistory, setShowHistory] = useState(false);
  const [showComboModal, setShowComboModal] = useState(false);
  const [selectedCombo, setSelectedCombo] = useState<typeof combos[0] | null>(null);
  const [showOffersModal, setShowOffersModal] = useState(false);
  const [appliedOffer, setAppliedOffer] = useState<string | null>(null);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [deliveryTime, setDeliveryTime] = useState<number | null>(null);
  const [notifications, setNotifications] = useState<{ id: string, message: string, type: 'success' | 'info' | 'warning' }[]>([]);
  const cartRef = useRef<HTMLDivElement>(null);

  const categories = [
    { id: 'clasicas', label: '🍕 Clásicas' },
    { id: 'especiales', label: '⭐ Especiales' },
    { id: 'calzones', label: '🥟 Calzones' },
    { id: 'bebidas', label: '🥤 Bebidas' }
  ];

  // Cargar datos guardados
  useEffect(() => {
    const saved = localStorage.getItem('focarela_order');
    if (saved) setCurrentOrder(JSON.parse(saved));
    const history = localStorage.getItem('focarela_history');
    if (history) setOrderHistory(JSON.parse(history));
    const cartSaved = localStorage.getItem('focarela_cart');
    if (cartSaved) setCart(JSON.parse(cartSaved));
  }, []);

  // Guardar carrito
  useEffect(() => {
    localStorage.setItem('focarela_cart', JSON.stringify(cart));
  }, [cart]);

  // Guardar pedido actual
  useEffect(() => {
    if (currentOrder) {
      localStorage.setItem('focarela_order', JSON.stringify(currentOrder));
    }
  }, [currentOrder]);

  // Notificaciones automáticas
  const addNotification = (message: string, type: 'success' | 'info' | 'warning') => {
    const id = Date.now().toString();
    setNotifications(prev => [...prev, { id, message, type }]);
    setTimeout(() => {
      setNotifications(prev => prev.filter(n => n.id !== id));
    }, 5000);
  };

  const handleAddToCart = (pizza: Pizza) => {
    setCart(prev => {
      const exists = prev.find(p => p.id === pizza.id);
      if (exists) {
        return prev.map(p => p.id === pizza.id ? { ...p, qty: p.qty + 1 } : p);
      }
      return [...prev, { ...pizza, qty: 1 }];
    });
    setIsCartOpen(true);
    addNotification(`🍕 ${pizza.name} agregado al carrito`, 'success');
  };

  const handleAddCombo = (combo: typeof combos[0]) => {
    const comboItems = combo.items.map(id => pizzas.find(p => p.id === id)).filter(Boolean) as Pizza[];
    comboItems.forEach(pizza => {
      setCart(prev => {
        const exists = prev.find(p => p.id === pizza.id);
        if (exists) {
          return prev.map(p => p.id === pizza.id ? { ...p, qty: p.qty + 1 } : p);
        }
        return [...prev, { ...pizza, qty: 1 }];
      });
    });
    setShowComboModal(false);
    setIsCartOpen(true);
    addNotification(`🎉 ${combo.name} agregado al carrito`, 'success');
  };

  const updateQty = (id: number, delta: number) => {
    setCart(prev => prev.map(p =>
      p.id === id ? { ...p, qty: Math.max(1, p.qty + delta) } : p
    ).filter(p => p.qty > 0));
  };

  const removeItem = (id: number) => {
    setCart(prev => prev.filter(p => p.id !== id));
  };

  const clearCart = () => {
    setCart([]);
    setIsCartOpen(false);
  };

  const cartTotal = cart.reduce((sum, item) => sum + (item.price * item.qty), 0);
  const deliveryFee = cartTotal > 60 ? 0 : 5;
  const total = cartTotal + deliveryFee;
  const cartCount = cart.reduce((sum, item) => sum + item.qty, 0);

  const filteredPizzas = pizzas.filter(p => {
    const matchCategory = p.category === selectedCategory;
    const matchSearch = p.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      p.description.toLowerCase().includes(searchTerm.toLowerCase());
    return matchCategory && matchSearch;
  });

  // Tiempo estimado de entrega
  const estimateDeliveryTime = () => {
    const baseTime = 25;
    const itemsCount = cart.reduce((sum, item) => sum + item.qty, 0);
    const extraTime = Math.floor(itemsCount / 3) * 5;
    return baseTime + extraTime;
  };

  const handleCheckout = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const form = new FormData(e.currentTarget);

    const order: Order = {
      id: 'FOC-' + String(Math.floor(1000 + Math.random() * 9000)),
      items: cart,
      total,
      cliente: {
        nombre: form.get('nombre') as string,
        dni: form.get('dni') as string,
        telefono: form.get('telefono') as string,
        direccion: form.get('direccion') as string,
        referencia: form.get('referencia') as string,
      },
      tipoEntrega: form.get('entrega') as 'Delivery' | 'Recojo',
      metodoPago: form.get('pago') as 'Yape' | 'Transferencia' | 'Efectivo',
      estado: 'Pendiente Pago',
      fecha: new Date().toLocaleString('es-PE'),
      nota: form.get('nota') as string || '',
    };

    setCurrentOrder(order);
    setShowCheckout(false);
    setShowPayment(true);
    setCart([]);
    setIsCartOpen(false);
    setDeliveryTime(estimateDeliveryTime());
    addNotification('📝 Pedido creado exitosamente', 'success');
  };

  const confirmPayment = () => {
    if (!currentOrder) return;
    const updated = { ...currentOrder, estado: 'Recibido' as const };
    setCurrentOrder(updated);
    setShowPayment(false);

    // Guardar en historial del cliente
    const history = [...orderHistory, updated];
    setOrderHistory(history);
    localStorage.setItem('focarela_history', JSON.stringify(history));

    // ── Enviar pedido al panel de administración (Pedidos.js) ──
    const ahora = new Date();
    const hora = ahora.getHours().toString().padStart(2, '0') + ':' + ahora.getMinutes().toString().padStart(2, '0');
    const pedidoAdmin = {
      numero: updated.id,
      cliente: updated.cliente.nombre,
      tipo: updated.tipoEntrega === 'Delivery' ? 'Delivery' : 'Para llevar',
      total: updated.total,
      hora,
      estado: 'En Cocina',
      metodoPago: updated.metodoPago,
      comprobante: 'Boleta',
      items: updated.items.map(i => ({ nombre: i.name, cantidad: i.qty, precio: i.price })),
      nota: updated.nota || '',
      telefono: updated.cliente.telefono,
      direccion: updated.cliente.direccion,
      origen: 'web', // identifica pedidos que vienen del sitio del cliente
    };
    const pedidosAdmin = JSON.parse(localStorage.getItem('focarela_pedidos_admin') || '[]');
    pedidosAdmin.unshift(pedidoAdmin);
    localStorage.setItem('focarela_pedidos_admin', JSON.stringify(pedidosAdmin));
    // Disparar evento para que Pedidos.js se actualice en tiempo real
    window.dispatchEvent(new Event('focarela_nuevo_pedido'));

    // Simular avance del pedido
    setTimeout(() => {
      const next = { ...updated, estado: 'En cocina' as const };
      setCurrentOrder(next);
      localStorage.setItem('focarela_order', JSON.stringify(next));
      addNotification('🔥 Tu pizza está en el horno', 'info');
    }, 5000);

    setTimeout(() => {
      if (currentOrder && currentOrder.tipoEntrega === 'Delivery') {
        const next = { ...currentOrder, estado: 'En camino' as const };
        setCurrentOrder(next);
        localStorage.setItem('focarela_order', JSON.stringify(next));
        addNotification('🛵 Tu pedido va en camino', 'info');
      }
    }, 15000);

    setTimeout(() => {
      if (currentOrder) {
        const next = { ...currentOrder, estado: 'Entregado' as const };
        setCurrentOrder(next);
        localStorage.setItem('focarela_order', JSON.stringify(next));
        addNotification('🍕 ¡Tu pizza ha llegado!', 'success');
        setShowRatingModal(true);
      }
    }, 25000);
  };

  const cancelOrder = () => {
    setCurrentOrder(null);
    localStorage.removeItem('focarela_order');
    setCart([]);
    setDeliveryTime(null);
    addNotification('❌ Pedido cancelado', 'warning');
  };

  const submitRating = (rating: number, comment: string) => {
    if (!currentOrder) return;
    const updated = { ...currentOrder, calificacion: rating, comentario: comment };
    const history = orderHistory.map(o => o.id === currentOrder.id ? updated : o);
    setOrderHistory(history);
    localStorage.setItem('focarela_history', JSON.stringify(history));
    setShowRatingModal(false);
    addNotification('⭐ ¡Gracias por tu calificación!', 'success');
  };

  // Vista de seguimiento de pedido
  if (currentOrder && !showCheckout && !showPayment) {
    const steps = ['Pendiente Pago', 'Recibido', 'En cocina', 'En camino', 'Entregado'];
    const currentStep = steps.indexOf(currentOrder.estado);
    const progress = (currentStep / (steps.length - 1)) * 100;

    return (
      <div className="min-h-screen bg-[#f8f5f0]">
        <header className="bg-white shadow-sm border-b border-[#e8d9c8] sticky top-0 z-50">
          <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <img src={logoFocarela} alt="Focarela" className="h-14 w-auto object-contain drop-shadow-sm" />
              <div className="leading-tight">
                <span className="text-base font-black text-[#2c1810] tracking-wide block">Focarela</span>
                <span className="text-[10px] text-[#8B4513] uppercase tracking-widest">Pizzería</span>
              </div>
            </div>
            <button
              onClick={cancelOrder}
              className="text-[#8B4513] hover:text-[#c0392b] font-medium text-sm px-4 py-2 border border-[#8B4513] rounded-full hover:bg-[#c0392b] hover:text-white hover:border-[#c0392b] transition-all"
            >
              ✕ Cancelar pedido
            </button>
          </div>
        </header>

        <div className="max-w-2xl mx-auto px-4 py-8">
          <div className="bg-white rounded-3xl shadow-lg p-8 border border-[#e8d9c8]">
            <div className="text-center mb-8">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4 animate-bounce">
                <span className="text-4xl">✓</span>
              </div>
              <h2 className="text-3xl font-bold text-[#2c1810]">¡Pedido Confirmado!</h2>
              <p className="text-[#8B4513] text-sm mt-1">Tu pizza está siendo preparada con ❤️</p>
            </div>

            <div className="bg-[#f8f5f0] rounded-2xl p-6 mb-8">
              <div className="flex justify-between items-center mb-4">
                <span className="text-sm text-[#8B4513]">N° de seguimiento</span>
                <span className="text-xl font-bold text-[#2c1810] tracking-wider">{currentOrder.id}</span>
              </div>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><span className="text-[#8B4513]">👤 Cliente</span><p className="font-semibold text-[#2c1810]">{currentOrder.cliente.nombre}</p></div>
                <div><span className="text-[#8B4513]">💰 Total</span><p className="font-semibold text-[#c0392b]">S/ {currentOrder.total.toFixed(2)}</p></div>
                <div><span className="text-[#8B4513]">🚚 Entrega</span><p className="font-semibold text-[#2c1810]">{currentOrder.tipoEntrega}</p></div>
                <div><span className="text-[#8B4513]">💳 Pago</span><p className="font-semibold text-[#2c1810]">{currentOrder.metodoPago}</p></div>
                {deliveryTime && currentOrder.tipoEntrega === 'Delivery' && (
                  <div className="col-span-2"><span className="text-[#8B4513]">⏱️ Tiempo estimado</span><p className="font-semibold text-[#2c1810]">{deliveryTime} minutos</p></div>
                )}
              </div>
            </div>

            {/* Barra de progreso */}
            <div className="mb-8">
              <div className="relative h-2 bg-[#f0e6db] rounded-full overflow-hidden">
                <div
                  className="absolute left-0 top-0 h-full bg-gradient-to-r from-[#c0392b] to-[#e74c3c] transition-all duration-1000"
                  style={{ width: `${progress}%` }}
                />
              </div>
              <div className="flex justify-between mt-2 text-xs">
                {steps.map((step, i) => (
                  <span key={step} className={i <= currentStep ? 'text-[#2c1810] font-semibold' : 'text-[#8B4513]'}>
                    {step}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-[#fdf6ed] border border-[#e8d9c8] rounded-xl p-4 mb-8">
              <p className="text-sm text-center">
                <span className="font-bold text-[#2c1810]">📌 Estado actual:</span>
                <span className="text-[#c0392b] font-bold ml-2">{currentOrder.estado}</span>
              </p>
              <p className="text-xs text-[#8B4513] text-center mt-1">
                {currentOrder.estado === 'En cocina' && '🔥 Tu pizza está en el horno artesanal'}
                {currentOrder.estado === 'Recibido' && '✅ Pago confirmado, comenzamos la preparación'}
                {currentOrder.estado === 'En camino' && '🛵 Tu pedido va en camino hacia ti'}
                {currentOrder.estado === 'Entregado' && '🍕 ¡Disfruta tu pizza!'}
                {currentOrder.estado === 'Pendiente Pago' && '⏳ Esperando confirmación de pago'}
              </p>
            </div>

            <div className="space-y-2">
              <h4 className="font-semibold text-[#2c1810]">📋 Resumen del pedido</h4>
              {currentOrder.items.map(item => (
                <div key={item.id} className="flex justify-between text-sm py-1 border-b border-[#f0e6db]">
                  <span>{item.qty}x {item.name}</span>
                  <span className="text-[#c0392b]">S/ {(item.price * item.qty).toFixed(2)}</span>
                </div>
              ))}
              <div className="flex justify-between font-bold pt-2 text-[#2c1810] border-t border-[#e8d9c8]">
                <span>Total</span>
                <span className="text-[#c0392b]">S/ {currentOrder.total.toFixed(2)}</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8f5f0] relative">
      {/* Notificaciones */}
      <div className="fixed top-20 right-4 z-50 space-y-2">
        {notifications.map(notif => (
          <div key={notif.id} className={`p-4 rounded-xl shadow-lg max-w-sm animate-slide-in-right border ${notif.type === 'success' ? 'bg-green-50 border-green-200 text-green-800' :
            notif.type === 'warning' ? 'bg-yellow-50 border-yellow-200 text-yellow-800' :
              'bg-blue-50 border-blue-200 text-blue-800'
            }`}>
            {notif.message}
          </div>
        ))}
      </div>

      {/* Header */}
      <header className="bg-white/95 backdrop-blur-lg shadow-sm sticky top-0 z-40 border-b border-[#e8d9c8]">
        <div className="max-w-7xl mx-auto px-4 py-3 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <img src={logoFocarela} alt="Focarela" className="h-14 w-auto object-contain drop-shadow-sm" />
            <div className="leading-tight hidden sm:block">
              <span className="text-base font-black text-[#2c1810] tracking-wide block">Focarela</span>
              <span className="text-[10px] text-[#8B4513] uppercase tracking-widest">Pizzería · Abancay</span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => setShowHistory(!showHistory)}
              className="hidden md:flex text-[#8B4513] text-sm items-center gap-1 px-3 py-1.5 bg-[#fdf6ed] rounded-full border border-[#e8d9c8] hover:bg-[#f0e6db] transition-all"
            >
              📋 Historial
            </button>
            <button
              onClick={() => setShowOffersModal(true)}
              className="hidden md:flex text-[#c0392b] text-sm items-center gap-1 px-3 py-1.5 bg-[#fdf6ed] rounded-full border border-[#c0392b]/30 hover:bg-[#c0392b] hover:text-white transition-all"
            >
              🎁 Ofertas
            </button>
            <button
              onClick={() => setShowComboModal(true)}
              className="hidden md:flex text-[#2c1810] text-sm items-center gap-1 px-3 py-1.5 bg-[#fdf6ed] rounded-full border border-[#e8d9c8] hover:bg-[#f0e6db] transition-all"
            >
              🎯 Combos
            </button>
            <button
              onClick={() => setIsCartOpen(true)}
              className="relative bg-[#2c1810] text-white px-5 py-2.5 rounded-full hover:bg-[#c0392b] transition-all font-medium flex items-center gap-2 shadow-md"
            >
              <svg width="18" height="18" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
              </svg>
              <span className="hidden sm:inline">Mi Pedido</span>
              {cartCount > 0 && (
                <span className="absolute -top-2 -right-2 bg-[#c0392b] text-white rounded-full w-6 h-6 flex items-center justify-center text-xs font-bold">
                  {cartCount}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Promo Banner */}
      {showPromo && (
        <div className="bg-gradient-to-r from-[#c0392b] to-[#e74c3c] text-white py-3 px-4 text-center relative">
          <button
            onClick={() => setShowPromo(false)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-white/70 hover:text-white"
          >
            ✕
          </button>
          <p className="text-sm font-medium animate-pulse">
            🎉 <span className="font-bold">Delivery GRATIS</span> en pedidos mayores a S/ 60 |
            <span className="hidden sm:inline"> 2x1 en pizzas clásicas los días martes</span>
          </p>
        </div>
      )}

      {/* Hero Section */}
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-[#2c1810] via-[#4a2511] to-[#6b3a1f]"></div>
        <div className="absolute inset-0 opacity-5" style={{
          backgroundImage: `url("data:image/svg+xml,%3Csvg width='60' height='60' viewBox='0 0 60 60' xmlns='http://www.w3.org/2000/svg'%3E%3Cg fill='none' fill-rule='evenodd'%3E%3Cg fill='%23ffffff' fill-opacity='0.4'%3E%3Cpath d='M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")`
        }}></div>
        <div className="relative max-w-7xl mx-auto px-4 py-16 md:py-24">
          <div className="grid md:grid-cols-2 gap-8 items-center">
            <div>
              <span className="inline-block bg-[#c0392b]/20 text-[#f1c40f] text-sm font-bold px-4 py-1.5 rounded-full mb-4 border border-[#c0392b]/30">
                Abancay
              </span>
              <h1 className="text-4xl md:text-5xl lg:text-6xl font-black text-white mb-4 leading-tight">
                El auténtico sabor <br className="hidden md:block" />
                <span className="text-[#f1c40f]">italiano</span> en tu mesa
              </h1>
              <p className="text-lg text-[#e8d9c8] mb-8 max-w-lg">
                Ingredientes frescos, masa artesanal y el toque único que nos hace la favorita de Abancay.
              </p>
              <div className="flex flex-wrap gap-3">
                <button className="bg-[#c0392b] text-white px-8 py-3.5 rounded-2xl font-bold hover:bg-[#e74c3c] transition-all shadow-lg hover:shadow-xl hover:-translate-y-0.5">
                  🛵 Delivery
                </button>
                <button className="bg-white/10 backdrop-blur text-white border-2 border-white/30 px-8 py-3.5 rounded-2xl font-bold hover:bg-white hover:text-[#2c1810] transition-all">
                  🏪 Recojo en tienda
                </button>
              </div>
            </div>
            <div className="hidden md:flex justify-center">
              <div className="relative">
                <div className="w-72 h-72 rounded-full bg-gradient-to-br from-[#c0392b]/30 to-[#f1c40f]/20 flex items-center justify-center border-4 border-[#f1c40f]/20 animate-pulse-slow">
                  <span className="text-8xl">🍕</span>
                </div>
                <div className="absolute -bottom-4 -right-4 bg-white rounded-2xl shadow-xl p-3 text-center border border-[#e8d9c8]">
                  <p className="text-lg font-bold text-[#2c1810]">25 min</p>
                  <p className="text-xs text-[#8B4513]">Tiempo promedio</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Categories */}
      <section className="bg-white sticky top-[68px] z-30 border-b border-[#e8d9c8] shadow-sm">
        <div className="max-w-7xl mx-auto px-4 py-3">
          <div className="flex gap-2 overflow-x-auto scrollbar-hide pb-1">
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-5 py-2.5 rounded-full font-medium whitespace-nowrap transition-all text-sm ${selectedCategory === cat.id
                  ? 'bg-[#2c1810] text-white shadow-lg'
                  : 'bg-[#f8f5f0] text-[#4a2511] hover:bg-[#f0e6db]'
                  }`}
              >
                {cat.label}
              </button>
            ))}
          </div>
        </div>
      </section>

      {/* Search */}
      <div className="max-w-7xl mx-auto px-4 py-4">
        <div className="relative">
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-[#8B4513]">🔍</span>
          <input
            type="text"
            placeholder="Busca tu pizza favorita..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-12 pr-4 py-3.5 bg-white border border-[#e8d9c8] rounded-2xl focus:outline-none focus:border-[#c0392b] focus:ring-2 focus:ring-[#c0392b]/20"
          />
        </div>
      </div>

      {/* Products */}
      <section className="max-w-7xl mx-auto px-4 pb-16">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-5">
          {filteredPizzas.map((pizza) => (
            <div key={pizza.id} className="group bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-[#e8d9c8] hover:border-[#c0392b]/30 hover:-translate-y-1">
              <div className="relative h-52 bg-gradient-to-br from-[#fdf6ed] to-[#f0e6db] overflow-hidden">
                <img
                  src={pizza.image}
                  alt={pizza.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  onError={(e) => {
                    e.currentTarget.style.display = 'none';
                    const parent = e.currentTarget.parentElement;
                    if (parent) {
                      const fallback = document.createElement('span');
                      fallback.className = 'text-7xl flex items-center justify-center w-full h-full';
                      fallback.textContent = '🍕';
                      parent.appendChild(fallback);
                    }
                  }}
                />
                <div className="absolute top-3 left-3 flex gap-2">
                  {pizza.badge && (
                    <span className="bg-[#f1c40f] text-[#2c1810] text-xs font-bold px-3 py-1 rounded-full shadow-md">
                      {pizza.badge}
                    </span>
                  )}
                  {pizza.popular && (
                    <span className="bg-[#c0392b] text-white text-xs font-bold px-3 py-1 rounded-full shadow-md">
                      🔥 Popular
                    </span>
                  )}
                </div>
                <div className="absolute bottom-3 right-3 bg-white/95 backdrop-blur px-3.5 py-2 rounded-xl shadow-lg">
                  <span className="font-bold text-[#2c1810]">S/ {pizza.price}</span>
                </div>
              </div>
              <div className="p-4">
                <h3 className="text-lg font-bold text-[#2c1810] mb-1">{pizza.name}</h3>
                <p className="text-[#8B4513] text-sm mb-4 line-clamp-2 h-10">{pizza.description}</p>
                <button
                  onClick={() => handleAddToCart(pizza)}
                  className="w-full bg-[#2c1810] text-white font-semibold py-3 rounded-xl hover:bg-[#c0392b] transition-all flex items-center justify-center gap-2 group/btn"
                >
                  <span className="group-hover/btn:rotate-90 transition-transform text-lg">+</span>
                  Agregar al pedido
                </button>
              </div>
            </div>
          ))}
        </div>
        {filteredPizzas.length === 0 && (
          <div className="text-center py-16">
            <span className="text-5xl mb-4 block">🔍</span>
            <p className="text-[#8B4513]">No encontramos pizzas con ese nombre</p>
          </div>
        )}
      </section>

      {/* Footer */}
      <footer className="bg-[#2c1810] text-[#e8d9c8] border-t border-[#4a2511]">
        <div className="max-w-7xl mx-auto px-4 py-12">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
            <div>
              <img src={logoFocarela} alt="Focarela" className="h-16 w-auto mb-3 object-contain" />
              <p className="text-lg font-black text-white tracking-wide mb-1">Focarela</p>
              <p className="text-sm text-[#8B4513]">Llevando el auténtico sabor a Abancay.</p>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Horario</h4>
              <p className="text-sm">Lunes - Domingo</p>
              <p className="text-sm font-bold text-[#f1c40f]">12:00 pm - 11:00 pm</p>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Contacto</h4>
              <p className="text-sm">📱 941 678 160</p>
              <p className="text-sm">📍 Av. Perú 123, Abancay</p>
            </div>
            <div>
              <h4 className="text-white font-bold mb-4">Síguenos</h4>
              <div className="flex gap-3">
                <span className="text-2xl">📸</span>
                <span className="text-2xl">📘</span>
                <span className="text-2xl">🐦</span>
              </div>
            </div>
          </div>
          <div className="border-t border-[#4a2511] mt-8 pt-8 text-center text-sm text-[#8B4513]">
            © 2026 Pizzería Focarela - Todos los derechos reservados
          </div>
        </div>
      </footer>

      {/* Cart Sidebar */}
      {isCartOpen && (
        <>
          <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50" onClick={() => setIsCartOpen(false)} />
          <div ref={cartRef} className="fixed right-0 top-0 h-full w-full max-w-md bg-white shadow-2xl z-50 flex flex-col">
            <div className="p-5 border-b border-[#e8d9c8] bg-[#fdf6ed]">
              <div className="flex justify-between items-center">
                <h3 className="text-xl font-bold text-[#2c1810] flex items-center gap-2">
                  🛒 Tu pedido
                  {cartCount > 0 && (
                    <span className="bg-[#c0392b] text-white text-sm px-3 py-1 rounded-full">{cartCount} items</span>
                  )}
                </h3>
                <button onClick={() => setIsCartOpen(false)} className="w-8 h-8 rounded-full hover:bg-[#e8d9c8] flex items-center justify-center text-[#8B4513]">✕</button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              {cart.length === 0 ? (
                <div className="text-center py-20">
                  <div className="text-7xl mb-4">🍕</div>
                  <p className="text-[#8B4513] text-lg font-medium">Tu carrito está vacío</p>
                  <p className="text-sm text-[#8B4513]/70">¡Elige tus pizzas favoritas!</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {cart.map(item => (
                    <div key={item.id} className="flex gap-4 p-4 bg-[#f8f5f0] rounded-xl border border-[#e8d9c8]">
                      <div className="w-12 h-12 rounded-lg overflow-hidden flex-shrink-0 bg-[#f0e6db] flex items-center justify-center">
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" onError={(e) => {
                          e.currentTarget.style.display = 'none';
                          const parent = e.currentTarget.parentElement;
                          if (parent) {
                            const fallback = document.createElement('span');
                            fallback.className = 'text-2xl';
                            fallback.textContent = '🍕';
                            parent.appendChild(fallback);
                          }
                        }} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <h4 className="font-semibold text-[#2c1810] text-sm truncate">{item.name}</h4>
                        <p className="text-[#c0392b] font-bold text-sm">S/ {item.price}</p>
                        <div className="flex items-center gap-2 mt-2">
                          <button
                            onClick={() => updateQty(item.id, -1)}
                            className="w-7 h-7 rounded-full bg-white border border-[#e8d9c8] flex items-center justify-center hover:bg-[#c0392b] hover:text-white hover:border-[#c0392b] transition-all text-[#2c1810]"
                          >
                            −
                          </button>
                          <span className="font-semibold w-6 text-center text-[#2c1810]">{item.qty}</span>
                          <button
                            onClick={() => updateQty(item.id, 1)}
                            className="w-7 h-7 rounded-full bg-white border border-[#e8d9c8] flex items-center justify-center hover:bg-[#c0392b] hover:text-white hover:border-[#c0392b] transition-all text-[#2c1810]"
                          >
                            +
                          </button>
                          <button
                            onClick={() => removeItem(item.id)}
                            className="ml-auto text-[#8B4513] text-xs hover:text-[#c0392b] transition-colors"
                          >
                            Eliminar
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {cart.length > 0 && (
              <div className="p-5 border-t border-[#e8d9c8] bg-white">
                <div className="space-y-1.5 mb-4 text-sm">
                  <div className="flex justify-between"><span className="text-[#8B4513]">Subtotal</span><span className="text-[#2c1810]">S/ {cartTotal.toFixed(2)}</span></div>
                  <div className="flex justify-between">
                    <span className="text-[#8B4513]">Delivery</span>
                    <span className={deliveryFee === 0 ? 'text-green-600 font-semibold' : 'text-[#2c1810]'}>
                      {deliveryFee === 0 ? '¡GRATIS!' : `S/ ${deliveryFee}`}
                    </span>
                  </div>
                  {cartTotal > 0 && cartTotal < 60 && (
                    <p className="text-xs text-[#8B4513]">Agrega S/ {(60 - cartTotal).toFixed(2)} para delivery gratis</p>
                  )}
                  <div className="flex justify-between font-bold text-lg pt-2 border-t border-[#e8d9c8]">
                    <span className="text-[#2c1810]">Total</span>
                    <span className="text-[#c0392b]">S/ {total.toFixed(2)}</span>
                  </div>
                </div>
                <button
                  onClick={() => { setIsCartOpen(false); setShowCheckout(true); }}
                  className="w-full bg-[#2c1810] text-white font-bold py-3.5 rounded-xl hover:bg-[#c0392b] transition-all shadow-lg hover:shadow-xl"
                >
                  Continuar al pago
                </button>
                <button
                  onClick={clearCart}
                  className="w-full mt-2 text-[#8B4513] text-sm hover:text-[#c0392b] transition-colors"
                >
                  Vaciar carrito
                </button>
              </div>
            )}
          </div>
        </>
      )}

      {/* Combo Modal */}
      {showComboModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-2xl max-h-[90vh] overflow-y-auto shadow-2xl border border-[#e8d9c8]">
            <div className="sticky top-0 bg-white p-5 border-b border-[#e8d9c8] rounded-t-3xl flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-[#2c1810]">🎯 Combos Especiales</h3>
                <p className="text-[#8B4513] text-sm">Ahorra con nuestras promociones</p>
              </div>
              <button onClick={() => setShowComboModal(false)} className="w-8 h-8 rounded-full hover:bg-[#f0e6db] flex items-center justify-center">✕</button>
            </div>
            <div className="p-5 space-y-4">
              {combos.map(combo => (
                <div key={combo.id} className="bg-[#f8f5f0] rounded-xl p-4 border border-[#e8d9c8] flex justify-between items-center">
                  <div>
                    <h4 className="font-bold text-[#2c1810]">{combo.name}</h4>
                    <p className="text-[#8B4513] text-sm">{combo.description}</p>
                    <p className="text-[#c0392b] font-bold">S/ {combo.price}</p>
                  </div>
                  <button
                    onClick={() => handleAddCombo(combo)}
                    className="bg-[#2c1810] text-white px-6 py-2 rounded-xl hover:bg-[#c0392b] transition-all font-medium"
                  >
                    Agregar
                  </button>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Offers Modal */}
      {showOffersModal && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-[#e8d9c8]">
            <div className="p-5 border-b border-[#e8d9c8] flex justify-between items-center">
              <h3 className="text-xl font-bold text-[#2c1810]">🎁 Ofertas del Día</h3>
              <button onClick={() => setShowOffersModal(false)} className="w-8 h-8 rounded-full hover:bg-[#f0e6db] flex items-center justify-center">✕</button>
            </div>
            <div className="p-5 space-y-4">
              {dailyOffers.map(offer => (
                <div key={offer.id} className="bg-[#fdf6ed] rounded-xl p-4 border border-[#f1c40f]/30">
                  <h4 className="font-bold text-[#2c1810]">{offer.name}</h4>
                  <p className="text-[#8B4513] text-sm">{offer.description}</p>
                  <span className="inline-block mt-2 bg-[#f1c40f] text-[#2c1810] text-xs font-bold px-3 py-1 rounded-full">
                    {offer.discount}% OFF
                  </span>
                </div>
              ))}
              <p className="text-xs text-[#8B4513] text-center">* Ofertas válidas solo por hoy</p>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && currentOrder && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl border border-[#e8d9c8] p-8 text-center">
            <div className="text-6xl mb-4">⭐</div>
            <h3 className="text-xl font-bold text-[#2c1810] mb-2">¡Califica tu experiencia!</h3>
            <p className="text-[#8B4513] text-sm mb-6">¿Qué tal estuvo tu pizza?</p>
            <div className="flex justify-center gap-3 mb-6">
              {[1, 2, 3, 4, 5].map(star => (
                <button
                  key={star}
                  onClick={() => submitRating(star, '')}
                  className="text-4xl hover:scale-125 transition-transform"
                >
                  {star <= 3 ? '⭐' : '🌟'}
                </button>
              ))}
            </div>
            <button
              onClick={() => submitRating(0, '')}
              className="text-[#8B4513] text-sm hover:underline"
            >
              Omitir
            </button>
          </div>
        </div>
      )}

      {/* Checkout Modal */}
      {showCheckout && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-lg max-h-[90vh] overflow-y-auto shadow-2xl border border-[#e8d9c8]">
            <div className="sticky top-0 bg-white p-5 border-b border-[#e8d9c8] rounded-t-3xl">
              <h3 className="text-xl font-bold text-[#2c1810]">📋 Completa tus datos</h3>
              <p className="text-[#8B4513] text-sm">Para preparar tu pedido al instante</p>
            </div>

            <form onSubmit={handleCheckout} className="p-5 space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-[#2c1810] mb-1 block">Nombre completo *</label>
                  <input name="nombre" required className="w-full px-4 py-3 border border-[#e8d9c8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#c0392b] focus:border-transparent bg-[#f8f5f0]" placeholder="Juan Pérez" />
                </div>
                <div>
                  <label className="text-sm font-medium text-[#2c1810] mb-1 block">DNI *</label>
                  <input name="dni" required pattern="[0-9]{8}" className="w-full px-4 py-3 border border-[#e8d9c8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#c0392b] focus:border-transparent bg-[#f8f5f0]" placeholder="12345678" />
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-[#2c1810] mb-1 block">📱 Teléfono WhatsApp *</label>
                <input name="telefono" required type="tel" className="w-full px-4 py-3 border border-[#e8d9c8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#c0392b] focus:border-transparent bg-[#f8f5f0]" placeholder="941 678 160" />
              </div>

              <div>
                <label className="text-sm font-medium text-[#2c1810] mb-2 block">🚚 Tipo de entrega</label>
                <div className="grid grid-cols-2 gap-3">
                  <label className="relative">
                    <input type="radio" name="entrega" value="Delivery" defaultChecked className="peer sr-only" />
                    <div className="p-3 border-2 border-[#e8d9c8] rounded-xl peer-checked:border-[#c0392b] peer-checked:bg-[#fdf6ed] text-center cursor-pointer hover:border-[#c0392b]/50 transition-all">
                      <span className="text-2xl block">🛵</span>
                      <span className="font-medium text-[#2c1810] text-sm">Delivery</span>
                    </div>
                  </label>
                  <label className="relative">
                    <input type="radio" name="entrega" value="Recojo" className="peer sr-only" />
                    <div className="p-3 border-2 border-[#e8d9c8] rounded-xl peer-checked:border-[#c0392b] peer-checked:bg-[#fdf6ed] text-center cursor-pointer hover:border-[#c0392b]/50 transition-all">
                      <span className="text-2xl block">🏪</span>
                      <span className="font-medium text-[#2c1810] text-sm">Recojo</span>
                    </div>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-[#2c1810] mb-1 block">📍 Dirección *</label>
                <input name="direccion" required className="w-full px-4 py-3 border border-[#e8d9c8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#c0392b] focus:border-transparent bg-[#f8f5f0]" placeholder="Av. Perú 123, Abancay" />
              </div>

              <div>
                <label className="text-sm font-medium text-[#2c1810] mb-1 block">📌 Referencia</label>
                <input name="referencia" className="w-full px-4 py-3 border border-[#e8d9c8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#c0392b] focus:border-transparent bg-[#f8f5f0]" placeholder="Frente al parque, cerca del mercado" />
              </div>

              <div>
                <label className="text-sm font-medium text-[#2c1810] mb-2 block">💳 Método de pago *</label>
                <div className="space-y-2">
                  <label className="flex items-center gap-3 p-4 border-2 border-[#e8d9c8] rounded-xl cursor-pointer has-[:checked]:border-[#c0392b] has-[:checked]:bg-[#fdf6ed] hover:border-[#c0392b]/50 transition-all">
                    <input type="radio" name="pago" value="Yape" defaultChecked />
                    <div className="w-10 h-10 bg-[#c0392b] rounded-lg flex items-center justify-center text-white font-bold">Y</div>
                    <div><p className="font-semibold text-[#2c1810]">Yape</p><p className="text-xs text-[#8B4513]">Pago inmediato</p></div>
                  </label>
                  <label className="flex items-center gap-3 p-4 border-2 border-[#e8d9c8] rounded-xl cursor-pointer has-[:checked]:border-[#c0392b] has-[:checked]:bg-[#fdf6ed] hover:border-[#c0392b]/50 transition-all">
                    <input type="radio" name="pago" value="Transferencia" />
                    <div className="w-10 h-10 bg-[#2c1810] rounded-lg flex items-center justify-center text-white">🏦</div>
                    <div><p className="font-semibold text-[#2c1810]">Transferencia</p><p className="text-xs text-[#8B4513]">BCP / BBVA</p></div>
                  </label>
                  <label className="flex items-center gap-3 p-4 border-2 border-[#e8d9c8] rounded-xl cursor-pointer has-[:checked]:border-[#c0392b] has-[:checked]:bg-[#fdf6ed] hover:border-[#c0392b]/50 transition-all">
                    <input type="radio" name="pago" value="Efectivo" />
                    <div className="w-10 h-10 bg-[#f1c40f] rounded-lg flex items-center justify-center text-[#2c1810]">💵</div>
                    <div><p className="font-semibold text-[#2c1810]">Efectivo</p><p className="text-xs text-[#8B4513]">Pago al recibir</p></div>
                  </label>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-[#2c1810] mb-1 block">📝 Nota adicional</label>
                <textarea name="nota" rows={2} className="w-full px-4 py-3 border border-[#e8d9c8] rounded-xl focus:outline-none focus:ring-2 focus:ring-[#c0392b] focus:border-transparent bg-[#f8f5f0]" placeholder="Sin cebolla, extra queso, etc..." />
              </div>

              <div className="bg-[#fdf6ed] rounded-xl p-4 border border-[#e8d9c8]">
                <div className="flex justify-between font-bold text-lg">
                  <span className="text-[#2c1810]">Total a pagar</span>
                  <span className="text-[#c0392b]">S/ {total.toFixed(2)}</span>
                </div>
              </div>

              <div className="flex gap-3 pt-2">
                <button type="button" onClick={() => setShowCheckout(false)} className="flex-1 py-3 border-2 border-[#e8d9c8] rounded-xl font-medium hover:bg-[#f8f5f0] transition-all text-[#2c1810]">Cancelar</button>
                <button type="submit" className="flex-1 py-3 bg-[#2c1810] text-white rounded-xl font-bold hover:bg-[#c0392b] transition-all shadow-lg">Confirmar pedido</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment Modal */}
      {showPayment && currentOrder && (
        <div className="fixed inset-0 bg-black/70 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl w-full max-w-md shadow-2xl p-8 border border-[#e8d9c8]">
            <div className="text-center mb-6">
              <h3 className="text-2xl font-bold text-[#2c1810]">💳 Realiza tu pago</h3>
              <p className="text-[#8B4513] text-sm">Pedido {currentOrder.id}</p>
            </div>

            <div className="bg-[#fdf6ed] rounded-2xl p-4 mb-6 text-center border border-[#e8d9c8]">
              <p className="text-[#8B4513] text-sm">Monto total</p>
              <p className="text-3xl font-bold text-[#c0392b]">S/ {currentOrder.total.toFixed(2)}</p>
            </div>

            {currentOrder.metodoPago === 'Yape' ? (
              <div>
                <div className="bg-[#c0392b] text-white rounded-2xl p-6 mb-6">
                  <p className="text-sm opacity-90 mb-2">📱 Yapea a:</p>
                  <p className="text-2xl font-bold mb-1">941 678 160</p>
                  <p className="text-sm opacity-90">Tito León Bazán</p>
                </div>
                <div className="bg-[#f8f5f0] rounded-2xl p-6 mb-6 border border-[#e8d9c8]">
                  <div className="w-48 h-48 bg-white mx-auto rounded-xl flex items-center justify-center text-7xl shadow-inner border border-[#e8d9c8]">
                    📱
                  </div>
                  <p className="text-xs text-[#8B4513] text-center mt-3">Escanea el QR en tu app Yape</p>
                </div>
              </div>
            ) : currentOrder.metodoPago === 'Transferencia' ? (
              <div className="bg-[#f8f5f0] rounded-2xl p-6 mb-6 border border-[#e8d9c8]">
                <h4 className="font-bold text-[#2c1810] mb-3">🏦 Datos de transferencia:</h4>
                <div className="space-y-2 text-sm">
                  <p><span className="text-[#8B4513]">Banco:</span> <span className="font-semibold text-[#2c1810]">BCP</span></p>
                  <p><span className="text-[#8B4513]">Cuenta:</span> <span className="font-semibold text-[#2c1810]">191-12345678-0-12</span></p>
                  <p><span className="text-[#8B4513]">CCI:</span> <span className="font-semibold text-[#2c1810] text-xs">00219100123456780123</span></p>
                  <p><span className="text-[#8B4513]">Titular:</span> <span className="font-semibold text-[#2c1810]">Pizzería Focarela SAC</span></p>
                  <div className="pt-2 border-t border-[#e8d9c8]">
                    <p className="font-bold text-[#c0392b] text-lg">Monto exacto: S/ {currentOrder.total.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="bg-[#f8f5f0] rounded-2xl p-6 mb-6 border border-[#e8d9c8] text-center">
                <p className="text-[#8B4513] text-lg">💵 Pago en efectivo</p>
                <p className="text-sm mt-2">Realiza el pago al recibir tu pedido</p>
              </div>
            )}

            <button
              onClick={confirmPayment}
              className="w-full bg-[#2c1810] text-white font-bold py-4 rounded-2xl hover:bg-[#c0392b] transition-all shadow-lg"
            >
              ✓ Ya realicé el pago
            </button>
            <p className="text-xs text-[#8B4513] text-center mt-3">Verificaremos tu pago en minutos</p>
          </div>
        </div>
      )}
    </div>
  );
}