package com.epiis.backfocarela.dto.response;

import java.sql.Date;

import com.epiis.backfocarela.message.GenericResponse;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResponseCaja extends GenericResponse {
    private String idCaja;
    private String idUsuario;
    private String usuarioNombre;
    private Date fecha;
    private Double totalIngresos;
    private Double totalEgresos;
    private Double saldoFinal;
    private Boolean estado;
}
