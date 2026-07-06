package com.epiis.backfocarela.dto.response;

import com.epiis.backfocarela.message.GenericResponse;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResponseDetalleVenta extends GenericResponse {
    private String idDetalleVenta;
    private String idVenta;
    private String idProducto;
    private String productoNombre;
    private Integer cantidad;
    private Double precioUnitario;
    private Double subtotal;
}
