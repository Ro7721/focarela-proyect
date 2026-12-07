package com.epiis.backfocarela.business;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.sql.Timestamp;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;
import java.util.UUID;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import com.epiis.backfocarela.controller.PedidoPublicoController.Confirmacion;
import com.epiis.backfocarela.dto.request.RequestPedidoPublico;
import com.epiis.backfocarela.dto.response.ResponsePedido;
import tools.jackson.databind.ObjectMapper;

@Service
public class IdempotenciaPedidoPublico {
    private final JdbcTemplate jdbc;
    private final BusinessPedidoPublico pedidos;
    private final ObjectMapper mapper;
    @Value("${focarela.pedido-publico.idempotencia-segundos:86400}")
    private long vigenciaSegundos;

    public IdempotenciaPedidoPublico(JdbcTemplate jdbc, BusinessPedidoPublico pedidos, ObjectMapper mapper) {
        this.jdbc = jdbc;
        this.pedidos = pedidos;
        this.mapper = mapper;
    }

    private record Registro(String huella, Timestamp vence, String codigo, String estado, BigDecimal total) {}

    @Transactional
    public Confirmacion crear(String clave, RequestPedidoPublico request) {
        String canonica;
        try {
            canonica = UUID.fromString(clave).toString();
            if (!canonica.equalsIgnoreCase(clave)) throw new IllegalArgumentException();
        } catch (RuntimeException e) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Idempotency-Key debe ser un UUID válido.");
        }
        String huella;
        try {
            huella = HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256")
                    .digest(mapper.writeValueAsString(request).getBytes(StandardCharsets.UTF_8)));
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException(e);
        }
        Instant ahora = Instant.now();
        Timestamp vence = Timestamp.from(ahora.plusSeconds(vigenciaSegundos));
        jdbc.update("INSERT INTO idempotencia_pedido_publico (clave, huella, vence_en) VALUES (?, ?, ?) "
                + "ON DUPLICATE KEY UPDATE clave=clave", canonica, huella, vence);
        List<Registro> filas = jdbc.query(
                "SELECT huella, vence_en, codigo, estado, total FROM idempotencia_pedido_publico WHERE clave=? FOR UPDATE",
                (rs, n) -> new Registro(rs.getString(1), rs.getTimestamp(2), rs.getString(3),
                        rs.getString(4), rs.getBigDecimal(5)), canonica);
        Registro registro = filas.get(0);
        if (!registro.vence().toInstant().isAfter(ahora)) {
            jdbc.update("UPDATE idempotencia_pedido_publico SET huella=?, vence_en=?, codigo=NULL, estado=NULL, total=NULL WHERE clave=?",
                    huella, vence, canonica);
        } else {
            if (!registro.huella().equals(huella)) {
                throw new ResponseStatusException(HttpStatus.CONFLICT, "La clave ya corresponde a otra solicitud.");
            }
            if (registro.codigo() != null) {
                Integer numOrden = jdbc.queryForObject(
                        "SELECT numOrden FROM Pedido WHERE idPedido=?", Integer.class, registro.codigo());
                return new Confirmacion(registro.codigo(), registro.estado(), registro.total(), numOrden);
            }
        }
        ResponsePedido pedido = pedidos.crear(request);
        jdbc.update("UPDATE idempotencia_pedido_publico SET codigo=?, estado=?, total=? WHERE clave=?",
                pedido.getIdPedido(), pedido.getEstado(), pedido.getTotal(), canonica);
        return new Confirmacion(pedido.getIdPedido(), pedido.getEstado(), pedido.getTotal(), pedido.getNumOrden());
    }
}
