package com.epiis.backfocarela.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestEstadoPedido {
    @NotBlank
    @Pattern(regexp = "Pendiente|En cocina|Listo|Entregado|Cancelado")
    private String estado;
}
