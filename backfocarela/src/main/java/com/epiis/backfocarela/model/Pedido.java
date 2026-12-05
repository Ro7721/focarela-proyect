package com.epiis.backfocarela.model;

import java.time.LocalDateTime;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "Pedido")
public class Pedido {
    @Id
    private String idPedido;

    @ManyToOne
    @JoinColumn(name = "idUsuario", nullable = false)
    private Usuario usuario;

    @ManyToOne
    @JoinColumn(name = "idCliente", nullable = false)
    private Cliente cliente;

    @Column(nullable = false)
    private LocalDateTime fecha = LocalDateTime.now();

    @Column(nullable = false, length = 30)
    private String estado;

    @Column(name = "tipoEntrega")
    private String tipoEntrega;

	@Column(name = "metodoPago")
    private String metodoPago;

	@Column(name = "referencia")
    private String referencia;

	@Column(name = "numOrden")
    private Integer numOrden;
}
