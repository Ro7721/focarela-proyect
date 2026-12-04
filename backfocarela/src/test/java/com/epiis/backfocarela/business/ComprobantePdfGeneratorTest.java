package com.epiis.backfocarela.business;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.List;

import org.apache.pdfbox.Loader;
import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.text.PDFTextStripper;
import org.junit.jupiter.api.Test;

import com.epiis.backfocarela.model.ComprobantePago;
import com.epiis.backfocarela.model.Venta;

class ComprobantePdfGeneratorTest {
    @Test
    void generar_createsReadablePdfWithSaleTotal() throws Exception {
        Venta venta = new Venta();
        venta.setIdVenta("venta-123");
        venta.setMetodoPago("Efectivo");
        venta.setTotal(18.5);

        ComprobantePago comprobante = new ComprobantePago();
        comprobante.setNumeroComprobante("B-20261127-ABC12345");
        comprobante.setTipoComprobante("BOLETA");
        comprobante.setFechaEmision(LocalDateTime.now());
        comprobante.setVenta(venta);
        comprobante.setNombreCliente("Cliente");
        comprobante.setTipoDocumento("SIN_DOCUMENTO");
        comprobante.setNumeroDocumento("-");

        byte[] pdf = new ComprobantePdfGenerator().generar(comprobante, List.of());

        try (PDDocument document = Loader.loadPDF(pdf)) {
            String content = new PDFTextStripper().getText(document);
            assertTrue(content.contains("venta-123"));
            assertTrue(content.contains("18.50"));
        }
    }
}
