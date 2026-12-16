package com.epiis.backfocarela.dto.response;

import java.time.LocalDateTime;

/** Datos mínimos para que el cliente consulte el avance de su pedido. */
public record ResponseSeguimientoPedidoPublico(
        String codigo,
        Integer numOrden,
        String estado,
        String tipoEntrega,
        LocalDateTime fecha) {}
