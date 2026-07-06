package com.epiis.backfocarela.dto.response;

import java.sql.Date;

import com.epiis.backfocarela.message.GenericResponse;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResponseGasto extends GenericResponse {
    private String idGasto;
    private String idCategoriaGasto;
    private String categoriaNombre;
    private Double monto;
    private Date fecha;
    private String descripcion;
}
