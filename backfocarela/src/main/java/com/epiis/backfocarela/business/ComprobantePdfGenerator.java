package com.epiis.backfocarela.business;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.math.BigDecimal;
import java.text.Normalizer;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import org.apache.pdfbox.pdmodel.PDDocument;
import org.apache.pdfbox.pdmodel.PDPage;
import org.apache.pdfbox.pdmodel.PDPageContentStream;
import org.apache.pdfbox.pdmodel.common.PDRectangle;
import org.apache.pdfbox.pdmodel.font.PDType1Font;
import org.apache.pdfbox.pdmodel.font.Standard14Fonts;
import org.apache.pdfbox.pdmodel.graphics.image.PDImageXObject;
import org.springframework.stereotype.Component;

import com.epiis.backfocarela.model.ComprobantePago;
import com.epiis.backfocarela.model.DetallePedido;

@Component
public class ComprobantePdfGenerator {
    private static final DateTimeFormatter FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");

    public byte[] generar(ComprobantePago comprobante, List<DetallePedido> detalles) throws IOException {
        boolean ticket = "TICKET".equalsIgnoreCase(comprobante.getTipoComprobante());
        try (PDDocument documento = new PDDocument(); ByteArrayOutputStream salida = new ByteArrayOutputStream()) {
            PDImageXObject logo = null;
            try (InputStream recurso = getClass().getResourceAsStream("/logo-focarela.png")) {
                if (recurso != null) logo = PDImageXObject.createFromByteArray(documento, recurso.readAllBytes(), "logo");
            }
            try (Pagina pagina = new Pagina(documento, comprobante, ticket, logo)) {
                for (DetallePedido detalle : detalles == null ? List.<DetallePedido>of() : detalles) {
                    pagina.producto(detalle);
                }
                pagina.total(comprobante.getVenta() == null ? null : comprobante.getVenta().getTotal());
            }
            documento.save(salida);
            return salida.toByteArray();
        }
    }

    private static final class Pagina implements AutoCloseable {
        private final PDDocument documento;
        private final ComprobantePago comprobante;
        private final boolean ticket;
        private final PDImageXObject logo;
        private final PDType1Font normal = new PDType1Font(Standard14Fonts.FontName.HELVETICA);
        private final PDType1Font negrita = new PDType1Font(Standard14Fonts.FontName.HELVETICA_BOLD);
        private final float ancho, alto, margen;
        private PDPageContentStream stream;
        private float y;

        Pagina(PDDocument documento, ComprobantePago comprobante, boolean ticket, PDImageXObject logo) throws IOException {
            this.documento = documento;
            this.comprobante = comprobante;
            this.ticket = ticket;
            this.logo = logo;
            ancho = ticket ? 226 : PDRectangle.A4.getWidth();
            alto = ticket ? 600 : PDRectangle.A4.getHeight();
            margen = ticket ? 14 : 42;
            nuevaPagina(true);
        }

        private void nuevaPagina(boolean inicio) throws IOException {
            if (stream != null) stream.close();
            PDPage hoja = new PDPage(new PDRectangle(ancho, alto));
            documento.addPage(hoja);
            stream = new PDPageContentStream(documento, hoja);
            y = alto - margen;
            if (inicio) {
                float desplazamiento = 0;
                if (logo != null) {
                    float h = ticket ? 32 : 48;
                    float w = h * logo.getWidth() / logo.getHeight();
                    stream.drawImage(logo, margen, y - h, w, h);
                    desplazamiento = w + 9;
                }
                texto("Focarela Pizzería", margen + desplazamiento, y - 13, negrita, ticket ? 11 : 19, true);
                texto(limpio(comprobante.getTipoComprobante()) + " de pago", margen + desplazamiento, y - 28, normal, ticket ? 8 : 11, false);
                y -= ticket ? 43 : 65;
                linea();
                campo("Número", comprobante.getNumeroComprobante());
                campo("Emisión", comprobante.getFechaEmision() == null ? null : comprobante.getFechaEmision().format(FECHA));
                if (comprobante.getVenta() != null && comprobante.getVenta().getPedido() != null) {
                    var pedido = comprobante.getVenta().getPedido();
                    if (pedido.getNumOrden() != null) campo("Pedido", String.format(Locale.ROOT, "PED-%03d", pedido.getNumOrden()));
                    campo("Modalidad", pedido.getTipoEntrega());
                }
                campo("Cliente", comprobante.getNombreCliente());
                if (!"SIN_DOCUMENTO".equalsIgnoreCase(comprobante.getTipoDocumento())) {
                    campo(comprobante.getTipoDocumento(), comprobante.getNumeroDocumento());
                }
                if (comprobante.getVenta() != null) campo("Pago", comprobante.getVenta().getMetodoPago());
                y -= 4;
            } else {
                texto("Focarela Pizzería · Detalle", margen, y, negrita, 11, true);
                y -= 20;
            }
            linea();
            if (!ticket) {
                texto("Cant.", margen, y, negrita, 10, false);
                texto("Descripción", margen + 48, y, negrita, 10, false);
                derecha("P. unitario", ancho - margen - 85, y, negrita, 10);
                derecha("Importe", ancho - margen, y, negrita, 10);
                y -= 16;
                linea();
            }
        }

        private void campo(String etiqueta, String valor) throws IOException {
            if (etiqueta == null || valor == null || valor.isBlank() || valor.equals("-")
                    || valor.equalsIgnoreCase("null") || valor.equalsIgnoreCase("undefined")) return;
            for (String fila : envolver(etiqueta + ": " + valor, ancho - 2 * margen, 10, normal)) {
                texto(fila, margen, y, normal, 10, false);
                y -= 13;
            }
        }

        void producto(DetallePedido detalle) throws IOException {
            String nombre = detalle.getProducto() == null ? "Producto" : detalle.getProducto().getNombre();
            int cantidad = detalle.getCantidad() == null ? 0 : detalle.getCantidad();
            BigDecimal precio = detalle.getPrecioUnitario();
            String unitario = precio == null ? "—" : moneda(precio);
            String importe = precio == null ? "—" : moneda(precio.multiply(BigDecimal.valueOf(cantidad)));
            float inicio = ticket ? margen : margen + 48;
            float espacio = ticket ? ancho - 2 * margen : ancho - margen - 185 - inicio;
            List<String> filas = envolver(nombre, espacio, 10, normal);
            for (int i = 0; i < filas.size(); i++) {
                if (y < 65) nuevaPagina(false);
                texto(filas.get(i), inicio, y, normal, 10, false);
                if (i == 0 && !ticket) {
                    texto(String.valueOf(cantidad), margen, y, normal, 10, false);
                    derecha(unitario, ancho - margen - 85, y, normal, 10);
                    derecha(importe, ancho - margen, y, normal, 10);
                }
                y -= 13;
            }
            if (ticket) {
                if (y < 65) nuevaPagina(false);
                texto(cantidad + " × " + unitario, margen, y, normal, 9, false);
                derecha(importe, ancho - margen, y, negrita, 10);
                y -= 14;
            }
            y -= 4;
        }

        void total(Double total) throws IOException {
            if (y < 95) nuevaPagina(false);
            linea();
            texto("Total pagado", margen, y, negrita, 12, true);
            if (total != null && Double.isFinite(total)) derecha(moneda(BigDecimal.valueOf(total)), ancho - margen, y, negrita, 12);
            y -= 25;
            for (String fila : envolver("¡Gracias por tu compra! Te esperamos pronto.", ancho - 2 * margen, 9, normal)) {
                texto(fila, margen, y, normal, 9, false);
                y -= 12;
            }
            for (String fila : envolver("Documento interno. No acredita emisión electrónica SUNAT.", ancho - 2 * margen, 8, normal)) {
                texto(fila, margen, y, normal, 8, false);
                y -= 10;
            }
        }

        private void linea() throws IOException {
            stream.setStrokingColor(0.65f);
            stream.setLineWidth(0.6f);
            stream.moveTo(margen, y + 4);
            stream.lineTo(ancho - margen, y + 4);
            stream.stroke();
            y -= 12;
        }

        private void texto(String valor, float x, float posicion, PDType1Font fuente, float size, boolean marca) throws IOException {
            stream.beginText();
            stream.setFont(fuente, size);
            if (marca) stream.setNonStrokingColor(0.65f, 0.18f, 0.10f);
            else stream.setNonStrokingColor(0.12f);
            stream.newLineAtOffset(x, posicion);
            stream.showText(limpio(valor));
            stream.endText();
        }

        private void derecha(String valor, float limite, float posicion, PDType1Font fuente, float size) throws IOException {
            texto(valor, limite - medida(valor, size, fuente), posicion, fuente, size, false);
        }

        public void close() throws IOException { if (stream != null) stream.close(); }
    }

    private static String moneda(BigDecimal valor) { return "S/ " + valor.setScale(2, java.math.RoundingMode.HALF_UP).toPlainString(); }

    private static String limpio(String valor) {
        if (valor == null) return "";
        String normalizado = Normalizer.normalize(valor, Normalizer.Form.NFC).replaceAll("[\\r\\n\\t]", " ");
        return normalizado.replaceAll("[^\\u0020-\\u00FF€–—’“”]", "?");
    }

    private static float medida(String valor, float size, PDType1Font fuente) throws IOException {
        return fuente.getStringWidth(limpio(valor)) * size / 1000;
    }

    private static List<String> envolver(String valor, float ancho, float size, PDType1Font fuente) throws IOException {
        List<String> filas = new ArrayList<>();
        String fila = "";
        for (String palabra : limpio(valor).split("\\s+")) {
            String candidato = fila.isEmpty() ? palabra : fila + " " + palabra;
            if (medida(candidato, size, fuente) <= ancho) { fila = candidato; continue; }
            if (!fila.isEmpty()) { filas.add(fila); fila = ""; }
            for (char letra : palabra.toCharArray()) {
                if (!fila.isEmpty() && medida(fila + letra, size, fuente) > ancho) { filas.add(fila); fila = ""; }
                fila += letra;
            }
        }
        if (!fila.isEmpty()) filas.add(fila);
        return filas;
    }
}
