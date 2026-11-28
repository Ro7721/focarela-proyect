package com.epiis.backfocarela.model;

import java.time.LocalDateTime;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "comprobante_pago")
public class ComprobantePago {
    @Id
    @Column(name = "idComprobante")
    private String idComprobante;

    @Column(name = "numeroComprobante", nullable = false, unique = true)
    private String numeroComprobante;

    @Column(name = "tipoComprobante", nullable = false)
    private String tipoComprobante;

    @OneToOne
    @JoinColumn(name = "idVenta", nullable = false, unique = true)
    private Venta venta;

    @Column(name = "nombreCliente", nullable = false)
    private String nombreCliente;

    @Column(name = "tipoDocumento", nullable = false)
    private String tipoDocumento;

    @Column(name = "numeroDocumento", nullable = false)
    private String numeroDocumento;

    @Column(name = "fechaEmision", nullable = false)
    private LocalDateTime fechaEmision;
}
