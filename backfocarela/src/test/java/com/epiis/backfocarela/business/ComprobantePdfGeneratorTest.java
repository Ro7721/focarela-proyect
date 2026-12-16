package com.epiis.backfocarela.business;

import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

import com.epiis.backfocarela.model.ComprobantePago;
import com.epiis.backfocarela.model.DetallePedido;
import com.epiis.backfocarela.model.Pedido;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.model.Venta;

class ComprobantePdfGeneratorTest {
    private ComprobantePago comprobante(String tipo) {
        Pedido pedido = new Pedido();
        pedido.setNumOrden(20);
        pedido.setTipoEntrega("Delivery");
        Venta venta = new Venta();
        venta.setIdVenta("venta-123");
        venta.setPedido(pedido);
        venta.setMetodoPago("Efectivo");
        venta.setTotal(18.5);
        ComprobantePago comprobante = new ComprobantePago();
        comprobante.setNumeroComprobante("B-20261127-ABC12345");
        comprobante.setTipoComprobante(tipo);
        comprobante.setFechaEmision(LocalDateTime.now());
        comprobante.setVenta(venta);
        comprobante.setNombreCliente("Cliente");
        comprobante.setTipoDocumento("SIN_DOCUMENTO");
        comprobante.setNumeroDocumento("-");
        return comprobante;
    }

    @Test
    void generaDocumentoLegibleSinIdentificadoresTecnicos() throws Exception {
        Producto producto = new Producto();
        producto.setNombre("Pizza familiar");
        producto.setPrecio(new BigDecimal("99.00"));
        DetallePedido detalle = new DetallePedido();
        detalle.setProducto(producto);
        detalle.setCantidad(2);
        detalle.setPrecioUnitario(new BigDecimal("9.25"));
        byte[] pdf = new ComprobantePdfGenerator().generar(comprobante("BOLETA"), List.of(detalle));
        try (PDDocument document = Loader.loadPDF(pdf)) {
            String content = new PDFTextStripper().getText(document);
            assertTrue(content.contains("PED-020"));
            assertTrue(content.contains("Pizza familiar"));
            assertTrue(content.contains("9.25"));
            assertTrue(content.contains("18.50"));
            assertFalse(content.contains("99.00"));
            assertFalse(content.contains("venta-123"));
            assertFalse(content.contains("SIN_DOCUMENTO"));
        }
    }

    @Test
    void paginaTicketsConMuchosProductos() throws Exception {
        Producto producto = new Producto();
        producto.setNombre("Pizza artesanal con descripción extensa para compartir en familia");
        DetallePedido detalle = new DetallePedido();
        detalle.setProducto(producto);
        detalle.setCantidad(1);
        detalle.setPrecioUnitario(BigDecimal.ONE);
        List<DetallePedido> detalles = new ArrayList<>();
        for (int i = 0; i < 40; i++) detalles.add(detalle);
        try (PDDocument documento = Loader.loadPDF(new ComprobantePdfGenerator().generar(comprobante("TICKET"), detalles))) {
            assertTrue(documento.getNumberOfPages() > 1);
            assertTrue(new PDFTextStripper().getText(documento).contains("Total pagado"));
        }
    }
}
