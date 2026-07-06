package com.epiis.backfocarela.dto.request;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class RequestDetalleVenta {
    private String idVenta;
    private String idProducto;
    private Integer cantidad;
    private Double precioUnitario;
    private Double subtotal;
}
