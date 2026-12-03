package com.epiis.backfocarela.model;

import java.math.BigDecimal;

import jakarta.persistence.Entity;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.Lob;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "producto")
public class Producto {
    @Id
    private String idProducto;
    @ManyToOne()
    @JoinColumn(name = "idCategoria") 
    private Categoria categoria;
    private String nombre; 
    private String descripcion;
    private BigDecimal precio; 
    @Lob
    @jakarta.persistence.Column(columnDefinition = "LONGTEXT")
    private String imagen;
    private Boolean estado; 
}
