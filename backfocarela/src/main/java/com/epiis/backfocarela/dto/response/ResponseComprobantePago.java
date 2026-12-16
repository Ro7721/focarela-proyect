package com.epiis.backfocarela.dto.response;

import java.time.LocalDateTime;

import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
public class ResponseComprobantePago {
    private String idComprobante;
    private String numeroComprobante;
    private String tipoComprobante;
    private String idVenta;
    private Integer numOrden;
    private String nombreCliente;
    private String tipoDocumento;
    private String numeroDocumento;
    private LocalDateTime fechaEmision;
    private Double total;
    private String urlPdf;
}
