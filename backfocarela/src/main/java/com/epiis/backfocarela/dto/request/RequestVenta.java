package com.epiis.backfocarela.dto.request;

import java.sql.Date;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class RequestVenta {
    private String idPedido;
    private Date fechaVenta;
    private Double total;
    private String metodoPago;
    private String estadoPago;
    private String tipoComprobante;
    private String dniCliente;
    private String nombreCliente;
    private String rucCliente;
    private String razonSocialCliente;
}
