package com.epiis.backfocarela.model;

import java.sql.Date;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "venta")
@Getter
@Setter
public class Venta {
    @Id
    @Column(name = "idVenta")
    private String idVenta;
    @ManyToOne
    @JoinColumn(name = "idPedido")
    private Pedido pedido;
    @Column(name = "fechaVenta")
    private Date fechaVenta;
    @Column(name = "total")
    private double total;
    @Column(name = "metodoPago")
    private String metodoPago;
    @Column(name = "estadoPago")
    private String estadoPago;

}
