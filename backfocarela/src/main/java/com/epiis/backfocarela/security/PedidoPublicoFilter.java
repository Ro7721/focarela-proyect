package com.epiis.backfocarela.security;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.util.ArrayDeque;
import java.util.HashMap;
import java.util.Iterator;
import java.util.Map;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ReadListener;
import jakarta.servlet.ServletException;
import jakarta.servlet.ServletInputStream;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletRequestWrapper;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import com.epiis.backfocarela.exception.ApiErrorResponse;

/** Protección local por proceso. No confiar en X-Forwarded-For. */
@Component
public class PedidoPublicoFilter extends OncePerRequestFilter {
    private final Map<String, ArrayDeque<Long>> solicitudes = new HashMap<>();
    @Value("${focarela.pedido-publico.max-body-bytes:16384}")
    private int maxBytes;
    @Value("${focarela.pedido-publico.rate-max:20}")
    private int maxSolicitudes;
    @Value("${focarela.pedido-publico.rate-window-ms:600000}")
    private long ventanaMs;
    @Value("${focarela.pedido-publico.max-ips:10000}")
    private int maxIps;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        return !"POST".equals(request.getMethod()) || !"/api/publico/pedidos".equals(request.getServletPath());
    }

    private synchronized boolean permitir(String ip) {
        long ahora = System.currentTimeMillis();
        Iterator<ArrayDeque<Long>> it = solicitudes.values().iterator();
        while (it.hasNext()) {
            ArrayDeque<Long> tiempos = it.next();
            while (!tiempos.isEmpty() && tiempos.peekFirst() <= ahora - ventanaMs) tiempos.removeFirst();
            if (tiempos.isEmpty()) it.remove();
        }
        ArrayDeque<Long> tiempos = solicitudes.get(ip);
        if (tiempos == null) {
            if (solicitudes.size() >= maxIps) return false;
            tiempos = new ArrayDeque<>();
            solicitudes.put(ip, tiempos);
        }
        if (tiempos.size() >= maxSolicitudes) return false;
        tiempos.addLast(ahora);
        return true;
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        if (!permitir(request.getRemoteAddr())) {
            ApiErrorResponse.write(response, 429, "No se pudo procesar la solicitud. Intenta más tarde.");
            return;
        }
        if (request.getContentLengthLong() > maxBytes) {
            ApiErrorResponse.write(response, 413, "El cuerpo de la solicitud es demasiado grande.");
            return;
        }
        byte[] bytes = request.getInputStream().readNBytes(maxBytes + 1);
        if (bytes.length > maxBytes) {
            ApiErrorResponse.write(response, 413, "El cuerpo de la solicitud es demasiado grande.");
            return;
        }
        chain.doFilter(new HttpServletRequestWrapper(request) {
            @Override public ServletInputStream getInputStream() {
                ByteArrayInputStream input = new ByteArrayInputStream(bytes);
                return new ServletInputStream() {
                    @Override public int read() { return input.read(); }
                    @Override public boolean isFinished() { return input.available() == 0; }
                    @Override public boolean isReady() { return true; }
                    @Override public void setReadListener(ReadListener listener) {
                        throw new UnsupportedOperationException("No se admite lectura asíncrona.");
                    }
                };
            }
        }, response);
    }

}
