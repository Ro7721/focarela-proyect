package com.epiis.backfocarela.controller;

import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.epiis.backfocarela.security.PedidoStreamService;

@RestController
public class PedidoStreamController {
    private final PedidoStreamService stream;

    public PedidoStreamController(PedidoStreamService stream) {
        this.stream = stream;
    }

    @GetMapping(path = "/api/staff/pedidos/stream", produces = MediaType.TEXT_EVENT_STREAM_VALUE)
    public SseEmitter conectar() {
        return stream.conectar();
    }
}
