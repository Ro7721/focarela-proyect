package com.epiis.backfocarela.dto.response;

import java.sql.Date;

import com.epiis.backfocarela.message.GenericResponse;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResponseVenta extends GenericResponse {
    private String idVenta;
    private String idPedido;
    private Date fechaVenta;
    private Double total;
    private String metodoPago;
    private String estadoPago;
	private Integer numOrden;
    private Boolean comprobanteDisponible;
}
