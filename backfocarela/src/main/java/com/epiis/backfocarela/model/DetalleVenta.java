package com.epiis.backfocarela.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "detalleventa")
@Getter
@Setter
public class DetalleVenta {
    @Id
    @Column(name = "idDetalleVenta")
    private String idDetalleVenta;
    @ManyToOne
    @JoinColumn(name = "idVenta")
    private Venta venta;
    @ManyToOne
    @JoinColumn(name = "idProducto")
    private Producto producto;
    private Integer cantidad;
    @Column(name = "precio_unitario")
    private Double precioUnitario;
    @Column(name = "subtotal")
    private Double subtotal;
}
