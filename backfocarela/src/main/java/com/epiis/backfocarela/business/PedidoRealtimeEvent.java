package com.epiis.backfocarela.business;

public record PedidoRealtimeEvent(String tipo, Payload payload) {
    public record Payload(String id, String estado, Resumen resumen) {}
    public record Resumen(String nombreCliente, int cantidadItems) {}
}
