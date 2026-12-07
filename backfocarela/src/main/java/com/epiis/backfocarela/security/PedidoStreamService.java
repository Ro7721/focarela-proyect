package com.epiis.backfocarela.security;

import java.io.IOException;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.TimeUnit;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import com.epiis.backfocarela.business.PedidoRealtimeEvent;

import jakarta.annotation.PostConstruct;
import jakarta.annotation.PreDestroy;

@Service
public class PedidoStreamService {
    private final CopyOnWriteArrayList<SseEmitter> emitters = new CopyOnWriteArrayList<>();
    private final long timeoutMs;
    private final long heartbeatMs;
    private final ScheduledExecutorService heartbeat = Executors.newSingleThreadScheduledExecutor(task -> {
        Thread thread = new Thread(task, "focarela-pedido-sse-heartbeat");
        thread.setDaemon(true);
        return thread;
    });

    public PedidoStreamService(
            @Value("${focarela.sse.timeout-ms:1800000}") long timeoutMs,
            @Value("${focarela.sse.heartbeat-ms:20000}") long heartbeatMs) {
        this.timeoutMs = timeoutMs;
        this.heartbeatMs = heartbeatMs;
    }

    @PostConstruct
    void iniciarHeartbeat() {
        heartbeat.scheduleAtFixedRate(this::latido, heartbeatMs, heartbeatMs, TimeUnit.MILLISECONDS);
    }

    public SseEmitter conectar() {
        SseEmitter emitter = new SseEmitter(timeoutMs);
        emitters.add(emitter);
        emitter.onCompletion(() -> emitters.remove(emitter));
        emitter.onTimeout(() -> {
            emitters.remove(emitter);
            emitter.complete();
        });
        emitter.onError(error -> emitters.remove(emitter));
        return emitter;
    }

    public void publicar(PedidoRealtimeEvent event) {
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().name(event.tipo()).data(event.payload()));
            } catch (IOException | IllegalStateException exception) {
                emitters.remove(emitter);
                emitter.completeWithError(exception);
            }
        }
    }

    private void latido() {
        for (SseEmitter emitter : emitters) {
            try {
                emitter.send(SseEmitter.event().comment("heartbeat"));
            } catch (IOException | IllegalStateException exception) {
                emitters.remove(emitter);
                emitter.completeWithError(exception);
            }
        }
    }

    @PreDestroy
    void cerrar() {
        heartbeat.shutdownNow();
        for (SseEmitter emitter : emitters) {
            emitters.remove(emitter);
            emitter.complete();
        }
    }
}
