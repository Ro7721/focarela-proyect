package com.epiis.backfocarela.dto.request;

import java.sql.Date;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestGasto {
    private String idCategoriaGasto;
    private Double monto;
    private Date fecha;
    private String descripcion;
}
