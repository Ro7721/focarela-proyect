package com.epiis.backfocarela.model;

import java.time.LocalDateTime;
import java.math.BigDecimal;
import jakarta.persistence.*;
import lombok.Getter;
import lombok.Setter;

@Getter
@Setter
@Entity
@Table(name = "pedido")
public class Pedido {
    @Id
    private String idPedido;

    @Column(name = "numeroPedido", nullable = false, unique = true, insertable = false, updatable = false,
            columnDefinition = "BIGINT UNSIGNED AUTO_INCREMENT")
    private Long numeroPedido;

    @ManyToOne
    @JoinColumn(name = "idUsuario")
    private Usuario usuario;

    @ManyToOne
    @JoinColumn(name = "idCliente", nullable = false)
    private Cliente cliente;

    @Column(nullable = false)
    private LocalDateTime fecha = LocalDateTime.now();

    @Column(nullable = false, length = 30)
    private String estado;

    @Column(name = "metodoPago", length = 50)
    private String metodoPago;

    @Column(length = 255)
    private String nota;

    @Column(name = "tipoEntrega", length = 50)
    private String tipoEntrega;

    @Column(nullable = false)
    private BigDecimal total = BigDecimal.ZERO;
}
