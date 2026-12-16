package com.epiis.backfocarela.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.support.TransactionTemplate;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;

import com.epiis.backfocarela.dto.request.RequestDetallePedido;
import com.epiis.backfocarela.dto.request.RequestPedido;
import com.epiis.backfocarela.dto.request.RequestPedidoPublico;
import com.epiis.backfocarela.dto.request.RequestVenta;
import com.epiis.backfocarela.model.ComprobantePago;
import com.epiis.backfocarela.model.Venta;
import com.epiis.backfocarela.repository.ClienteRepo;
import com.epiis.backfocarela.repository.ComprobantePagoRepo;
import com.epiis.backfocarela.repository.DetallePedidoRepo;
import com.epiis.backfocarela.repository.PedidoRepo;
import com.epiis.backfocarela.repository.ProductoRepo;
import com.epiis.backfocarela.repository.VentaRepo;

/** Requiere la base MySQL del proyecto; los datos creados se limpian en finally. */
@SpringBootTest
class BusinessVentaConcurrenciaIntegrationTest {
    @Autowired private BusinessPedidoPublico pedidosPublicos;
    @Autowired private BusinessVenta businessVenta;
    @Autowired private BusinessPedido businessPedido;
    @Autowired private SeguimientoPedidoPublico seguimiento;
    @Autowired private ProductoRepo productoRepo;
    @Autowired private PedidoRepo pedidoRepo;
    @Autowired private VentaRepo ventaRepo;
    @Autowired private DetallePedidoRepo detallePedidoRepo;
    @Autowired private ComprobantePagoRepo comprobanteRepo;
    @Autowired private ClienteRepo clienteRepo;
    @Autowired private PlatformTransactionManager transactionManager;

    @Test
    void dosCobrosSimultaneosCreanComoMaximoUnaVentaPagadaYUnComprobante() throws Exception {
        var producto = productoRepo.findByEstadoTrue().stream()
                .filter(item -> item.getPrecio() != null && item.getPrecio().signum() > 0)
                .findFirst().orElseThrow(() -> new IllegalStateException("Se requiere un producto activo con precio."));
        RequestDetallePedido detalle = new RequestDetallePedido();
        detalle.setIdProducto(producto.getIdProducto());
        detalle.setCantidad(1);
        RequestPedidoPublico solicitudPedido = new RequestPedidoPublico();
        solicitudPedido.setNombre("Prueba Cobro Concurrente");
        solicitudPedido.setTelefono("987654321");
        solicitudPedido.setTipoEntrega("RECOJO");
        solicitudPedido.setDetalles(List.of(detalle));

        TransactionTemplate transaccion = new TransactionTemplate(transactionManager);
        var pedido = transaccion.execute(status -> pedidosPublicos.crear(solicitudPedido));
        String idPedido = pedido.getIdPedido();
        CountDownLatch inicio = new CountDownLatch(1);
        var ejecutor = Executors.newFixedThreadPool(2);
        try {
            autenticar("COCINA");
            RequestPedido preparar = new RequestPedido();
            preparar.setEstado("En cocina");
            businessPedido.update(idPedido, preparar);
            preparar.setEstado("Listo");
            businessPedido.update(idPedido, preparar);

            autenticar("CAJERO");
            RequestPedido entrega = new RequestPedido();
            entrega.setEstado("Entregado");
            ResponseStatusException impago = org.junit.jupiter.api.Assertions.assertThrows(
                    ResponseStatusException.class, () -> businessPedido.update(idPedido, entrega));
            assertEquals(409, impago.getStatusCode().value(), "No se puede entregar sin pago.");

            var solicitudVenta = new RequestVenta();
            solicitudVenta.setIdPedido(idPedido);
            solicitudVenta.setEstadoPago("PAGADO");
            solicitudVenta.setMetodoPago("Efectivo");
            solicitudVenta.setTipoComprobante("BOLETA");

            var primero = ejecutor.submit(() -> cobrarCuandoSeLibere(inicio, solicitudVenta));
            var segundo = ejecutor.submit(() -> cobrarCuandoSeLibere(inicio, solicitudVenta));
            inicio.countDown();
            ResultadoCobro resultado1 = primero.get(20, TimeUnit.SECONDS);
            ResultadoCobro resultado2 = segundo.get(20, TimeUnit.SECONDS);

            List<Venta> ventas = ventaRepo.findByPedido_IdPedido(idPedido);
            assertEquals(1, ventas.size(), "Solo debe quedar una venta para el pedido.");
            assertTrue(ventas.get(0).getEstadoPago().equals("PAGADO"));
            ComprobantePago comprobante = comprobanteRepo.findByVenta_IdVenta(ventas.get(0).getIdVenta())
                    .orElseThrow(() -> new AssertionError("El pago debe emitir su comprobante."));
            assertEquals(ventas.get(0).getIdVenta(), comprobante.getVenta().getIdVenta());
            assertEquals(1, List.of(resultado1, resultado2).stream().filter(ResultadoCobro::exitoso).count());
            assertEquals(1, List.of(resultado1, resultado2).stream().filter(r -> r.estado() == 409).count());

            businessPedido.update(idPedido, entrega);
            assertEquals("Entregado", seguimiento.consultar(idPedido).estado(),
                    "El seguimiento público debe reflejar la entrega confirmada.");
        } finally {
            SecurityContextHolder.clearContext();
            ejecutor.shutdownNow();
            transaccion.executeWithoutResult(status -> limpiarPedido(idPedido, pedido.getIdCliente()));
        }
    }

    private void autenticar(String rol) {
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                "prueba", "", List.of(new SimpleGrantedAuthority("ROLE_" + rol))));
    }

    private ResultadoCobro cobrarCuandoSeLibere(CountDownLatch inicio, RequestVenta solicitud) throws Exception {
        inicio.await(10, TimeUnit.SECONDS);
        try {
            businessVenta.insert(solicitud);
            return new ResultadoCobro(true, 200);
        } catch (ResponseStatusException error) {
            return new ResultadoCobro(false, error.getStatusCode().value());
        }
    }

    private void limpiarPedido(String idPedido, String idCliente) {
        ventaRepo.findByPedido_IdPedido(idPedido).forEach(venta -> {
            comprobanteRepo.findByVenta_IdVenta(venta.getIdVenta()).ifPresent(comprobanteRepo::delete);
            ventaRepo.delete(venta);
        });
        detallePedidoRepo.deleteAll(detallePedidoRepo.findByPedido_IdPedido(idPedido));
        pedidoRepo.deleteById(idPedido);
        clienteRepo.deleteById(idCliente);
    }

    private record ResultadoCobro(boolean exitoso, int estado) {}
}
