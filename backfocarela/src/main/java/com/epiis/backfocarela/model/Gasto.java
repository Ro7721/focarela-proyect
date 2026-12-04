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
@Table(name = "gasto")
@Getter
@Setter
public class Gasto {
    @Id
    @Column(name = "idGasto")
    private String idGasto;
    @ManyToOne
    @JoinColumn(name = "idCategoriaGasto")
    private CategoriaGasto categoriaGasto;
    @Column(name = "monto")
    private Double monto;
    @Column(name = "fecha")
    private Date fecha;
    @Column(name = "descripcion")
    private String descripcion;
}
