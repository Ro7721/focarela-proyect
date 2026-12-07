package com.epiis.backfocarela.dto.request;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestDetallePedido {

    @NotBlank(message = "El pedido debe tener entre 1 y 30 productos válidos.")
    @Size(max = 36, message = "El pedido debe tener entre 1 y 30 productos válidos.")
    private String idProducto;

    @NotNull(message = "El pedido debe tener entre 1 y 30 productos válidos.")
    @Min(value = 1, message = "El pedido debe tener entre 1 y 30 productos válidos.")
    @Max(value = 50, message = "El pedido debe tener entre 1 y 30 productos válidos.")
    private Integer cantidad;
}
