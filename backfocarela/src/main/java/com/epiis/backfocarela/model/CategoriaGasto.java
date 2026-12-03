package com.epiis.backfocarela.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Entity
@Table(name = "categoriagasto")
@Getter
@Setter
public class CategoriaGasto {
    @Id
    @Column(name = "idCategoriaGasto")
    private String idCategoriaGasto;
    @Column(name = "nombre")
    private String nombre;
    @Column(name = "descripcion")
    private String descripcion;
}
