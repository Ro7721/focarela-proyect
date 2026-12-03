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
@Table(name = "caja")
@Getter
@Setter
public class Caja {
    @Id
    @Column(name = "idCaja")
    private String idCaja;
    @ManyToOne()
    @JoinColumn(name = "idUsuario")
    private Usuario usuario;
    @Column(name = "fecha")
    private Date fecha;
    @Column(name = "totalIngresos")
    private Double totalIngresos;
    @Column(name = "totalEgresos")
    private Double totalEgresos;
    @Column(name = "saldoFinal")
    private double saldoFinal;
    @Column(name = "estado")
    private Boolean estado;
}
