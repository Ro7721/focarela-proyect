package com.epiis.backfocarela.dto.response;

import com.epiis.backfocarela.message.GenericResponse;
import lombok.Getter;
import lombok.Setter;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Getter
@Setter
public class ResponsePedido extends GenericResponse {
    private String idPedido;
    private String idCliente;
    private String idUsuario;
    private LocalDateTime fecha;
    private String estado;
	private String tipoEntrega;
	private String metodoPago;
	private String referencia;
	private Integer numOrden;
    private List<ResponseDetallePedido> detalles;
    private BigDecimal total;
}
