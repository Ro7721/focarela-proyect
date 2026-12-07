package com.epiis.backfocarela.dto.request;

import java.time.LocalDate;

import lombok.Getter;
import lombok.Setter;

@Setter
@Getter
public class RequestVenta {
    private String idPedido;
    private LocalDate fechaVenta;
    private Double total;
    private String metodoPago;
    private String estadoPago;
    private String tipoComprobante;
    private String dniCliente;
    private String nombreCliente;
    private String rucCliente;
    private String razonSocialCliente;

    /** Accept yyyy-MM-dd and legacy ISO timestamps, preserving their date part. */
    public void setFechaVenta(String value) {
        if (value == null || value.isBlank()) {
            this.fechaVenta = null;
            return;
        }
        this.fechaVenta = LocalDate.parse(value.length() >= 10 ? value.substring(0, 10) : value);
    }
}
