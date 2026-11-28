package com.epiis.backfocarela.dto.request;

import jakarta.validation.constraints.NotBlank;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestLogin {

    @NotBlank
    private String correo;

    @NotBlank
    private String password;
}
