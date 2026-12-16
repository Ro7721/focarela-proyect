package com.epiis.backfocarela.business;

import java.util.UUID;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

import com.epiis.backfocarela.dto.response.ResponseSeguimientoPedidoPublico;
import com.epiis.backfocarela.dto.response.ResponseSeguimientoPedidoPorOrden;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.repository.PedidoRepo;

@Service
public class SeguimientoPedidoPublico {
    private static final ZoneId ZONA_LIMA = ZoneId.of("America/Lima");
    private final PedidoRepo pedidos;

    public SeguimientoPedidoPublico(PedidoRepo pedidos) {
        this.pedidos = pedidos;
    }

    public ResponseSeguimientoPedidoPublico consultar(String codigo) {
        try {
            UUID uuid = UUID.fromString(codigo);
            if (!uuid.toString().equalsIgnoreCase(codigo)) throw new IllegalArgumentException();
        } catch (RuntimeException exception) {
            throw noEncontrado();
        }
        Pedido pedido = pedidos.findForPublicTracking(codigo).orElseThrow(this::noEncontrado);
        return new ResponseSeguimientoPedidoPublico(pedido.getIdPedido(), pedido.getNumOrden(),
                pedido.getEstado(), pedido.getTipoEntrega(), pedido.getFecha());
    }

    public ResponseSeguimientoPedidoPorOrden consultarPorOrden(Integer numOrden, String telefono) {
        if (numOrden == null || numOrden < 1) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Ingresa un número de pedido entero y positivo.");
        }
        if (telefono == null || !telefono.matches("9\\d{8}")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST,
                    "Ingresa un celular válido de 9 dígitos que empiece con 9.");
        }

        LocalDate hoyLima = LocalDate.now(ZONA_LIMA);
        LocalDateTime desde = hoyLima.atStartOfDay();
        LocalDateTime hasta = hoyLima.plusDays(1).atStartOfDay();
        List<Pedido> coincidencias = pedidos.findForPublicTrackingByOrderAndPhone(
                numOrden, desde, hasta, telefono);
        if (coincidencias.size() != 1) throw noEncontrado();

        Pedido pedido = coincidencias.get(0);
        return new ResponseSeguimientoPedidoPorOrden(pedido.getNumOrden(), pedido.getEstado(),
                pedido.getTipoEntrega(), pedido.getFecha());
    }

    private ResponseStatusException noEncontrado() {
        return new ResponseStatusException(HttpStatus.NOT_FOUND, "No se encontró el pedido.");
    }
}
