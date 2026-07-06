package com.epiis.backfocarela.dto.response;

import com.epiis.backfocarela.message.GenericResponse;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResponseCategoriaGasto extends GenericResponse {
    private String idCategoriaGasto;
    private String nombre;
    private String descripcion;
}
