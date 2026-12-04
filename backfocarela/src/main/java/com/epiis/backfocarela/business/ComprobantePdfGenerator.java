package com.epiis.backfocarela.business;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.text.Normalizer;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.springframework.stereotype.Component;

import com.epiis.backfocarela.model.ComprobantePago;
import com.epiis.backfocarela.model.DetallePedido;

@Component
public class ComprobantePdfGenerator {
    private static final DateTimeFormatter DATE_FORMAT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    public byte[] generar(ComprobantePago comprobante, List<DetallePedido> detalles) throws IOException {
        try (PDDocument document = new PDDocument();
                ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            PDType1Font regular = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
            PDType1Font bold = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
            PDPageContentStream stream = null;
            float y = 0;

            for (int index = -1; index < detalles.size(); index++) {
                if (stream == null || y < 100) {
                    if (stream != null) {
                        stream.close();
                    }
                    PDPage page = new PDPage(PDRectangle.A4);
                    document.addPage(page);
                    stream = new PDPageContentStream(document, page);
                    y = 790;
                    y = line(stream, bold, 16, 50, y, "FOCARELA - COMPROBANTE DE PAGO");
                    y = line(stream, regular, 10, 50, y, "Documento interno; no acredita emision electronica SUNAT.");
                    y = line(stream, regular, 10, 50, y,
                            "Numero: " + comprobante.getNumeroComprobante() + "    Tipo: "
                                    + comprobante.getTipoComprobante());
                    y = line(stream, regular, 10, 50, y,
                            "Fecha: " + comprobante.getFechaEmision().format(DATE_FORMAT));
                    y = line(stream, regular, 10, 50, y, "Venta: " + comprobante.getVenta().getIdVenta());
                    y = line(stream, regular, 10, 50, y,
                            "Cliente: " + comprobante.getNombreCliente() + "    "
                                    + comprobante.getTipoDocumento() + ": " + comprobante.getNumeroDocumento());
                    y = line(stream, regular, 10, 50, y,
                            "Metodo de pago: " + comprobante.getVenta().getMetodoPago());
                    y = line(stream, bold, 11, 50, y, "DETALLE");
                    y -= 3;
                }

                if (index >= 0) {
                    DetallePedido detalle = detalles.get(index);
                    String item = detalle.getCantidad() + " x " + detalle.getProducto().getNombre();
                    y = line(stream, regular, 10, 50, y, item);
                }
            }

            y -= 10;
            line(stream, bold, 12, 50, y, "TOTAL: S/ "
                    + String.format(Locale.US, "%.2f", comprobante.getVenta().getTotal()));
            stream.close();
            document.save(output);
            return output.toByteArray();
        }
    }

    private float line(
            PDPageContentStream stream,
            PDType1Font font,
            float size,
            float x,
            float y,
            String text) throws IOException {
        stream.beginText();
        stream.setFont(font, size);
        stream.newLineAtOffset(x, y);
        stream.showText(toPdfText(text));
        stream.endText();
        return y - size - 8;
    }

    private String toPdfText(String value) {
        String normalized = Normalizer.normalize(value, Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        return normalized.replaceAll("[^\\x20-\\x7E]", "?");
    }
}
