package com.epiis.backfocarela.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "configuracion")
public class Configuracion {
    @Id
    @Column(name = "idConfiguracion")
    private String idConfiguracion;

    private String clave;
    private String valor;
}
