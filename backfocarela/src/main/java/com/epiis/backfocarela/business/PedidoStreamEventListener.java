package com.epiis.backfocarela.business;

import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionalEventListener;
import org.springframework.transaction.event.TransactionPhase;

import com.epiis.backfocarela.security.PedidoStreamService;

@Component
public class PedidoStreamEventListener {
    private final PedidoStreamService stream;

    public PedidoStreamEventListener(PedidoStreamService stream) {
        this.stream = stream;
    }

    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT, fallbackExecution = true)
    public void alConfirmarTransaccion(PedidoRealtimeEvent event) {
        stream.publicar(event);
    }
}
