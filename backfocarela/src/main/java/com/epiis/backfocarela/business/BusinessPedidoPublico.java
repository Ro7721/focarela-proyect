package com.epiis.backfocarela.business;

import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.UUID;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.epiis.backfocarela.dto.request.RequestDetallePedido;
import com.epiis.backfocarela.dto.request.RequestPedidoPublico;
import com.epiis.backfocarela.dto.response.ResponsePedido;
import com.epiis.backfocarela.model.Cliente;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.repository.ClienteRepo;
import com.epiis.backfocarela.repository.PedidoRepo;

@Service
public class BusinessPedidoPublico {
    private static final ZoneId ZONA_LIMA = ZoneId.of("America/Lima");
    private final ClienteRepo clienteRepo;
    private final PedidoRepo pedidoRepo;
    private final PedidoWriter pedidoWriter;
    private final PedidoMapper pedidoMapper;
    private final ApplicationEventPublisher eventPublisher;

    @Value("${focarela.pedido-publico.max-items:30}")
    private int maxItems;
    @Value("${focarela.pedido-publico.max-cantidad:50}")
    private int maxCantidad;
    @Value("${focarela.pedido-publico.max-nombre:100}")
    private int maxNombre;
    @Value("${focarela.pedido-publico.max-direccion:200}")
    private int maxDireccion;

    public BusinessPedidoPublico(ClienteRepo clienteRepo, PedidoRepo pedidoRepo, PedidoWriter pedidoWriter,
            PedidoMapper pedidoMapper, ApplicationEventPublisher eventPublisher) {
        this.clienteRepo = clienteRepo;
        this.pedidoRepo = pedidoRepo;
        this.pedidoWriter = pedidoWriter;
        this.pedidoMapper = pedidoMapper;
        this.eventPublisher = eventPublisher;
    }

    @Transactional
    public ResponsePedido crear(RequestPedidoPublico request) {
        if (request.getNombre().trim().length() > maxNombre
                || request.getDetalles().size() > maxItems
                || request.getDetalles().stream().anyMatch(item -> item.getCantidad() > maxCantidad)) {
            throw new IllegalArgumentException("El pedido debe tener entre 1 y 30 productos válidos.");
        }
        String direccion = limpiar(request.getDireccion());
        if (("DELIVERY".equals(request.getTipoEntrega()) && direccion == null)
                || (direccion != null && direccion.length() > maxDireccion)) {
            throw new IllegalArgumentException("Ingresa una dirección válida de hasta 200 caracteres.");
        }

        Cliente cliente = new Cliente();
        cliente.setIdCliente(UUID.randomUUID().toString());
        cliente.setNombre(request.getNombre().trim());
        cliente.setTelefono(request.getTelefono().trim());
        cliente.setDireccion(direccion);
        clienteRepo.save(cliente);

        LocalDateTime fecha = LocalDateTime.now(ZONA_LIMA);
        Pedido pedido = new Pedido();
        pedido.setIdPedido(UUID.randomUUID().toString());
        pedido.setCliente(cliente);
        pedido.setFecha(fecha);
        pedido.setEstado("Pendiente");
        pedido.setTipoEntrega("DELIVERY".equals(request.getTipoEntrega()) ? "Delivery" : "Para llevar");
        pedido.setReferencia(direccion);
        pedido.setNumOrden(pedidoWriter.generarNumOrden(fecha.toLocalDate()));
        pedidoRepo.save(pedido);
        pedidoWriter.guardarDetalles(pedido, request.getDetalles());

        int cantidadItems = request.getDetalles().stream()
                .mapToInt(RequestDetallePedido::getCantidad).sum();
        publicarEvento(pedido, cantidadItems);
        return pedidoMapper.map(pedido);
    }

    private void publicarEvento(Pedido pedido, int cantidadItems) {
        eventPublisher.publishEvent(new PedidoRealtimeEvent("pedido_creado",
                new PedidoRealtimeEvent.Payload(pedido.getIdPedido(), pedido.getEstado(),
                        new PedidoRealtimeEvent.Resumen(pedido.getCliente().getNombre(), cantidadItems))));
    }

    private String limpiar(String valor) {
        return valor == null || valor.isBlank() ? null : valor.trim();
    }
}
