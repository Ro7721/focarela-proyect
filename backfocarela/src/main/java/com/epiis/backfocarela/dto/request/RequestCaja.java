package com.epiis.backfocarela.dto.request;

import java.sql.Date;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestCaja {
    private String idUsuario;
    private Date fecha;
    private Double totalIngresos;
    private Double totalEgresos;
    private Double saldoFinal;
    private Boolean estado;
}
