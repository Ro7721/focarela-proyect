package com.epiis.backfocarela.dto.request;

import java.util.List;

import jakarta.validation.Valid;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import jakarta.validation.constraints.Pattern;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestPedidoPublico {
    @NotBlank
    @Size(min = 2, max = 255)
    private String nombre;

    @NotBlank
    @Pattern(regexp = "[0-9]{9}")
    private String telefono;

    @Email
    @Size(max = 255)
    private String correo;

    @NotBlank
    @Size(min = 5, max = 255)
    private String direccion;

    @Size(max = 255)
    private String referencia;

    @Size(max = 255)
    private String nota;

    @NotEmpty
    @Size(max = 50)
    @Valid
    private List<RequestDetallePedido> detalles;
}
