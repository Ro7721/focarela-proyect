package com.epiis.backfocarela.dto.response;

import java.time.LocalDateTime;

/** Respuesta mínima del seguimiento por número de orden y teléfono. */
public record ResponseSeguimientoPedidoPorOrden(
        Integer numOrden,
        String estado,
        String tipoEntrega,
        LocalDateTime fecha) {}
