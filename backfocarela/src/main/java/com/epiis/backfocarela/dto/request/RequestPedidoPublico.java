package com.epiis.backfocarela.dto.request;

import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.NotNull;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestPedidoPublico {
    @NotBlank(message = "Ingresa un nombre válido de hasta 100 caracteres.")
    @Size(max = 100, message = "Ingresa un nombre válido de hasta 100 caracteres.")
    @Pattern(regexp = "[\\p{L}\\p{M} .'-]+", message = "Ingresa un nombre válido de hasta 100 caracteres.")
    private String nombre;

    @NotBlank(message = "Ingresa un celular válido de 9 dígitos.")
    @Pattern(regexp = "9\\d{8}", message = "Ingresa un celular válido de 9 dígitos.")
    private String telefono;

    @NotBlank(message = "Selecciona una modalidad de entrega válida.")
    @Pattern(regexp = "DELIVERY|RECOJO", message = "Selecciona una modalidad de entrega válida.")
    private String tipoEntrega;

    @Size(max = 200, message = "Ingresa una dirección válida de hasta 200 caracteres.")
    @Pattern(regexp = "[^<>\\p{Cntrl}]*", message = "Ingresa una dirección válida de hasta 200 caracteres.")
    private String direccion;

    private String sitioWeb;

    @NotNull(message = "El pedido debe tener entre 1 y 30 productos válidos.")
    @NotEmpty(message = "El pedido debe tener entre 1 y 30 productos válidos.")
    @Size(max = 30, message = "El pedido debe tener entre 1 y 30 productos válidos.")
    @Valid
    private List<@NotNull(message = "El pedido debe tener entre 1 y 30 productos válidos.") @Valid RequestDetallePedido> detalles;
}
