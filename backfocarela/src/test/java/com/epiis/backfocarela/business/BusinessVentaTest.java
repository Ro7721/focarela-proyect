package com.epiis.backfocarela.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.Proxy;
import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.atomic.AtomicInteger;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import com.epiis.backfocarela.dto.request.RequestVenta;
import com.epiis.backfocarela.model.ComprobantePago;
import com.epiis.backfocarela.model.DetallePedido;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.model.Venta;
import com.epiis.backfocarela.repository.ComprobantePagoRepo;
import com.epiis.backfocarela.repository.DetallePedidoRepo;
import com.epiis.backfocarela.repository.PedidoRepo;
import com.epiis.backfocarela.repository.VentaRepo;

class BusinessVentaTest {
    private static final String ID_PEDIDO = "pedido-publico-1";
    private final List<Venta> ventas = new ArrayList<>();
    private final Set<String> comprobantes = new java.util.HashSet<>();
    private final AtomicInteger emisiones = new AtomicInteger();
    private final AtomicInteger eventosPago = new AtomicInteger();
    private Pedido pedido;
    private BusinessVenta businessVenta;
    private RequestVenta solicitudPago;

    @BeforeEach
    void preparar() {
        ventas.clear();
        comprobantes.clear();
        emisiones.set(0);
        eventosPago.set(0);

        pedido = new Pedido();
        pedido.setIdPedido(ID_PEDIDO);
        pedido.setNumOrden(31);
        pedido.setEstado("Listo");

        Producto producto = new Producto();
        producto.setPrecio(new BigDecimal("12.50"));
        DetallePedido detalle = new DetallePedido();
        detalle.setProducto(producto);
        detalle.setCantidad(2);
        detalle.setPrecioUnitario(new BigDecimal("12.50"));

        VentaRepo ventaRepo = doble(VentaRepo.class, (metodo, args) -> switch (metodo) {
            case "findByPedido_IdPedido" -> ventas.stream()
                    .filter(venta -> venta.getPedido() != null
                            && ID_PEDIDO.equals(venta.getPedido().getIdPedido()))
                    .toList();
            case "findAll" -> List.copyOf(ventas);
            case "findByIdForPaymentUpdate", "findById" -> ventas.stream()
                    .filter(venta -> args[0].equals(venta.getIdVenta())).findFirst();
            case "save" -> {
                Venta venta = (Venta) args[0];
                if (ventas.stream().noneMatch(item -> item.getIdVenta().equals(venta.getIdVenta()))) {
                    ventas.add(venta);
                }
                yield venta;
            }
            case "delete" -> null;
            default -> inesperado(metodo);
        });
        PedidoRepo pedidoRepo = doble(PedidoRepo.class, (metodo, args) -> switch (metodo) {
            case "findByIdForPaymentUpdate", "findById" -> ID_PEDIDO.equals(args[0])
                    ? Optional.of(pedido) : Optional.empty();
            default -> inesperado(metodo);
        });
        DetallePedidoRepo detalleRepo = doble(DetallePedidoRepo.class, (metodo, args) -> switch (metodo) {
            case "findByPedido_IdPedido" -> List.of(detalle);
            default -> inesperado(metodo);
        });
        ComprobantePagoRepo comprobanteRepo = doble(ComprobantePagoRepo.class, (metodo, args) -> switch (metodo) {
            case "findByVenta_IdVenta" -> comprobantes.contains(args[0])
                    ? Optional.of(new ComprobantePago()) : Optional.empty();
            case "findVentaIdsConComprobante" -> ventas.stream()
                    .map(Venta::getIdVenta).filter(comprobantes::contains).collect(java.util.stream.Collectors.toSet());
            default -> inesperado(metodo);
        });
        BusinessComprobantePago emisores = new BusinessComprobantePago(null, null, null) {
            @Override
            public ComprobantePago emitirSiPagada(Venta venta, RequestVenta request) {
                emisiones.incrementAndGet();
                return null;
            }
        };
        businessVenta = new BusinessVenta(ventaRepo, pedidoRepo, detalleRepo, emisores, comprobanteRepo,
                event -> eventosPago.incrementAndGet());

        solicitudPago = new RequestVenta();
        solicitudPago.setIdPedido(ID_PEDIDO);
        solicitudPago.setMetodoPago("Yape");
        solicitudPago.setEstadoPago("PAGADO");
        solicitudPago.setTipoComprobante("BOLETA");
    }

    @Test
    void confirmaPagoActualizandoLaVentaPendienteExistente() {
        Venta pendiente = venta("venta-existente", "PENDIENTE");
        ventas.add(pendiente);

        var respuesta = businessVenta.insert(solicitudPago);

        assertEquals(pendiente.getIdVenta(), respuesta.getIdVenta());
        assertEquals("PAGADO", pendiente.getEstadoPago());
        assertEquals("Yape/Plin", pendiente.getMetodoPago());
        assertEquals(25.0, pendiente.getTotal());
        assertEquals(1, ventas.size());
        assertEquals(1, emisiones.get());
        assertEquals(1, eventosPago.get());
    }

    @Test
    void rechazaCobroCuandoYaExisteVentaPagada() {
        ventas.add(venta("venta-pagada", "PAGADO"));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> businessVenta.insert(solicitudPago));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals(1, ventas.size());
        assertEquals(0, emisiones.get());
    }

    @Test
    void requiereRevisionSiHayMasDeUnaVentaParaElPedido() {
        ventas.add(venta("venta-1", "PENDIENTE"));
        ventas.add(venta("venta-2", "PAGADO"));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> businessVenta.insert(solicitudPago));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals(2, ventas.size());
    }

    @Test
    void requiereRevisionSiLaVentaExistenteEstaAnulada() {
        ventas.add(venta("venta-anulada", "ANULADO"));

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> businessVenta.insert(solicitudPago));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
    }

    @Test
    void listaSiLaVentaTieneComprobanteEmitido() {
        Venta pagada = venta("venta-con-boleta", "PAGADO");
        ventas.add(pagada);
        comprobantes.add(pagada.getIdVenta());

        var respuesta = businessVenta.getAll();

        assertEquals(1, respuesta.size());
        assertEquals(true, respuesta.get(0).getComprobanteDisponible());
    }

    @Test
    void recuperaComprobanteSinModificarNiVolverACobrarVentaPagada() {
        Venta pagada = venta("venta-pagada-sin-comprobante", "PAGADO");
        pagada.setMetodoPago("Efectivo");
        ventas.add(pagada);
        RequestVenta recuperacion = new RequestVenta();
        recuperacion.setIdPedido(ID_PEDIDO);
        recuperacion.setEstadoPago("PAGADO");
        recuperacion.setMetodoPago("Tarjeta");
        recuperacion.setTipoComprobante("BOLETA");

        var respuesta = businessVenta.update(pagada.getIdVenta(), recuperacion);

        assertEquals("PAGADO", pagada.getEstadoPago());
        assertEquals("Efectivo", pagada.getMetodoPago());
        assertEquals(25.0, pagada.getTotal());
        assertEquals(1, emisiones.get());
        assertEquals(1, ventas.size());
        assertEquals(pagada.getIdVenta(), respuesta.getIdVenta());
    }

    @Test
    void bloqueaCambiarUnaVentaPagadaAEstadoPendiente() {
        Venta pagada = venta("venta-pagada", "PAGADO");
        ventas.add(pagada);
        RequestVenta request = new RequestVenta();
        request.setIdPedido(ID_PEDIDO);
        request.setEstadoPago("PENDIENTE");

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> businessVenta.update(pagada.getIdVenta(), request));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals("PAGADO", pagada.getEstadoPago());
    }

    @Test
    void bloqueaEliminarUnaVentaPagadaAunqueFalteElComprobante() {
        Venta pagada = venta("venta-pagada", "PAGADO");
        ventas.add(pagada);

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> businessVenta.delete(pagada.getIdVenta()));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals(1, ventas.size());
    }

    private Venta venta(String id, String estado) {
        Venta venta = new Venta();
        venta.setIdVenta(id);
        venta.setPedido(pedido);
        venta.setEstadoPago(estado);
        venta.setTotal(25.0);
        venta.setMetodoPago("Efectivo");
        return venta;
    }

    private static <T> T doble(Class<T> tipo, RepositorioFake fake) {
        return tipo.cast(Proxy.newProxyInstance(tipo.getClassLoader(), new Class<?>[] { tipo },
                (proxy, method, args) -> {
                    if (method.getDeclaringClass() == Object.class) {
                        return switch (method.getName()) {
                            case "toString" -> tipo.getSimpleName() + "Fake";
                            case "hashCode" -> System.identityHashCode(proxy);
                            case "equals" -> proxy == args[0];
                            default -> null;
                        };
                    }
                    return fake.invocar(method.getName(), args == null ? new Object[0] : args);
                }));
    }

    private static Object inesperado(String metodo) {
        throw new AssertionError("Método de repositorio no esperado en este test: " + metodo);
    }

    @FunctionalInterface
    private interface RepositorioFake {
        Object invocar(String metodo, Object[] args);
    }
}
