package com.epiis.backfocarela.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;

import java.lang.reflect.Proxy;
import java.util.List;
import java.util.Optional;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.server.ResponseStatusException;

import com.epiis.backfocarela.dto.request.RequestPedido;
import com.epiis.backfocarela.dto.response.ResponsePedido;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Venta;
import com.epiis.backfocarela.repository.ClienteRepo;
import com.epiis.backfocarela.repository.PedidoRepo;
import com.epiis.backfocarela.repository.UsuarioRepo;
import com.epiis.backfocarela.repository.VentaRepo;

class BusinessPedidoEntregaTest {
    private Pedido pedido;
    private List<Venta> ventas;
    private BusinessPedido business;

    @BeforeEach
    void preparar() {
        pedido = new Pedido();
        pedido.setIdPedido("pedido-publico");
        pedido.setEstado("Listo");
        ventas = List.of();

        PedidoRepo pedidos = doble(PedidoRepo.class, (method, args) -> switch (method) {
            case "findByIdForPaymentUpdate", "findById" -> Optional.of(pedido);
            case "save" -> args[0];
            default -> throw new AssertionError("Llamada inesperada: " + method);
        });
        VentaRepo repoVentas = doble(VentaRepo.class, (method, args) -> switch (method) {
            case "findByPedido_IdPedido" -> ventas;
            default -> throw new AssertionError("Llamada inesperada: " + method);
        });
        PedidoMapper mapper = new PedidoMapper(null, null) {
            @Override
            public ResponsePedido map(Pedido value) {
                ResponsePedido response = new ResponsePedido();
                response.setIdPedido(value.getIdPedido());
                response.setEstado(value.getEstado());
                response.setDetalles(List.of());
                return response;
            }
        };
        business = new BusinessPedido(pedidos, null, null, null, mapper, event -> {}, repoVentas);
        SecurityContextHolder.getContext().setAuthentication(new UsernamePasswordAuthenticationToken(
                "cajero", "", List.of(new SimpleGrantedAuthority("ROLE_CAJERO"))));
    }

    @AfterEach
    void limpiarAutenticacion() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void bloqueaLaEntregaDirectaDePedidoPublicoImpago() {
        RequestPedido request = solicitudEntrega();

        ResponseStatusException error = assertThrows(ResponseStatusException.class,
                () -> business.update("pedido-publico", request));

        assertEquals(HttpStatus.CONFLICT, error.getStatusCode());
        assertEquals("Listo", pedido.getEstado());
    }

    @Test
    void permiteEntregaPagadaSinExigirUsuarioCreador() {
        Venta pagada = new Venta();
        pagada.setEstadoPago("PAGADO");
        ventas = List.of(pagada);

        ResponsePedido response = business.update("pedido-publico", solicitudEntrega());

        assertEquals("Entregado", response.getEstado());
        assertEquals("Entregado", pedido.getEstado());
        assertNull(pedido.getUsuario());
    }

    private RequestPedido solicitudEntrega() {
        RequestPedido request = new RequestPedido();
        request.setEstado("Entregado");
        return request;
    }

    private static <T> T doble(Class<T> type, Fake fake) {
        return type.cast(Proxy.newProxyInstance(type.getClassLoader(), new Class<?>[] { type },
                (proxy, method, args) -> fake.call(method.getName(), args == null ? new Object[0] : args)));
    }

    @FunctionalInterface
    private interface Fake {
        Object call(String method, Object[] args);
    }
}
