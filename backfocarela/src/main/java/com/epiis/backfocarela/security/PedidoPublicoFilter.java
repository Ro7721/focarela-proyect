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
    private final Map<String, ArrayDeque<Long>> consultasSeguimiento = new HashMap<>();
    private final Map<String, ArrayDeque<Long>> consultasSeguimientoPorOrden = new HashMap<>();
    @Value("${focarela.pedido-publico.max-body-bytes:16384}")
    private int maxBytes;
    @Value("${focarela.pedido-publico.rate-max:20}")
    private int maxSolicitudes;
    @Value("${focarela.pedido-publico.rate-window-ms:600000}")
    private long ventanaMs;
    @Value("${focarela.pedido-publico.max-ips:10000}")
    private int maxIps;
    @Value("${focarela.pedido-publico.seguimiento-rate-max:60}")
    private int maxConsultasSeguimiento;
    @Value("${focarela.pedido-publico.seguimiento-rate-window-ms:600000}")
    private long ventanaSeguimientoMs;
    @Value("${focarela.pedido-publico.seguimiento-numero-rate-max:30}")
    private int maxConsultasSeguimientoPorOrden;
    @Value("${focarela.pedido-publico.seguimiento-numero-rate-window-ms:600000}")
    private long ventanaSeguimientoPorOrdenMs;

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getServletPath();
        return !("POST".equals(request.getMethod()) && "/api/publico/pedidos".equals(path))
                && !("GET".equals(request.getMethod()) && esConsultaSeguimiento(path));
    }

    private synchronized boolean permitir(String ip) {
        return permitir(solicitudes, ip, maxSolicitudes, ventanaMs);
    }

    private synchronized boolean permitirSeguimiento(String ip) {
        return permitir(consultasSeguimiento, ip, maxConsultasSeguimiento, ventanaSeguimientoMs);
    }

    private synchronized boolean permitirSeguimientoPorOrden(String ip) {
        return permitir(consultasSeguimientoPorOrden, ip, maxConsultasSeguimientoPorOrden,
                ventanaSeguimientoPorOrdenMs);
    }

    private boolean permitir(Map<String, ArrayDeque<Long>> limite, String ip, int maximo, long ventana) {
        long ahora = System.currentTimeMillis();
        Iterator<ArrayDeque<Long>> it = limite.values().iterator();
        while (it.hasNext()) {
            ArrayDeque<Long> tiempos = it.next();
            while (!tiempos.isEmpty() && tiempos.peekFirst() <= ahora - ventana) tiempos.removeFirst();
            if (tiempos.isEmpty()) it.remove();
        }
        ArrayDeque<Long> tiempos = limite.get(ip);
        if (tiempos == null) {
            if (limite.size() >= maxIps) return false;
            tiempos = new ArrayDeque<>();
            limite.put(ip, tiempos);
        }
        if (tiempos.size() >= maximo) return false;
        tiempos.addLast(ahora);
        return true;
    }

    private boolean esConsultaSeguimiento(String path) {
        String prefijo = "/api/publico/pedidos/";
        return path.startsWith(prefijo) && !path.substring(prefijo.length()).contains("/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        boolean seguimiento = "GET".equals(request.getMethod());
        if (seguimiento) {
            if ("/api/publico/pedidos/seguimiento".equals(request.getServletPath())) {
                if (!permitirSeguimientoPorOrden(request.getRemoteAddr())) {
                    response.setHeader("Retry-After", Long.toString(Math.max(1, ventanaSeguimientoPorOrdenMs / 1000)));
                    ApiErrorResponse.write(response, 429, "Se excedió el límite de consultas. Intenta más tarde.");
                    return;
                }
                chain.doFilter(request, response);
                return;
            }
            if (!permitirSeguimiento(request.getRemoteAddr())) {
                ApiErrorResponse.write(response, 429, "Se excedió el límite de consultas. Intenta más tarde.");
                return;
            }
            chain.doFilter(request, response);
            return;
        }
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
