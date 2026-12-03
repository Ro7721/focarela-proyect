package com.epiis.backfocarela.dto.request;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestConsultaPedidoPublico {
    @NotBlank
    @Size(max = 24)
    @Pattern(regexp = "(?i)(PED-)?[0-9]{1,20}")
    private String numeroPedido;

    @NotBlank
    @Pattern(regexp = "[0-9]{9}")
    private String telefono;
}
