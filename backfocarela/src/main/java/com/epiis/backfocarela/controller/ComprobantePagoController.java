package com.epiis.backfocarela.controller;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import java.util.Locale;

import com.epiis.backfocarela.business.BusinessComprobantePago;
import com.epiis.backfocarela.dto.response.ResponseComprobantePago;

@RestController
@RequestMapping(path = "comprobante")
public class ComprobantePagoController {
    private final BusinessComprobantePago businessComprobantePago;

    public ComprobantePagoController(BusinessComprobantePago businessComprobantePago) {
        this.businessComprobantePago = businessComprobantePago;
    }

    @GetMapping(path = "venta/{idVenta}")
    public ResponseEntity<ResponseComprobantePago> buscarPorVenta(@PathVariable String idVenta) {
        return ResponseEntity.ok(businessComprobantePago.getByVentaId(idVenta));
    }

    @GetMapping(path = "{idComprobante}")
    public ResponseEntity<ResponseComprobantePago> buscarPorId(@PathVariable String idComprobante) {
        return ResponseEntity.ok(businessComprobantePago.getById(idComprobante));
    }

    @GetMapping(path = "{idComprobante}/pdf", produces = MediaType.APPLICATION_PDF_VALUE)
    public ResponseEntity<byte[]> descargarPdf(
            @PathVariable String idComprobante,
            @RequestParam(defaultValue = "false") boolean descargar) {
        String disposition = descargar ? "attachment" : "inline";
        ResponseComprobantePago comprobante = businessComprobantePago.getById(idComprobante);
        String tipo = comprobante.getTipoComprobante().toLowerCase(Locale.ROOT);
        tipo = tipo.substring(0, 1).toUpperCase(Locale.ROOT) + tipo.substring(1);
        String numero = comprobante.getNumOrden() == null
                ? comprobante.getNumeroComprobante().replaceAll("[^a-zA-Z0-9-]", "")
                : String.format(Locale.ROOT, "PED-%03d", comprobante.getNumOrden());
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.builder(disposition)
                                .filename("Focarela-" + tipo + "-" + numero + ".pdf")
                                .build()
                                .toString())
                .body(businessComprobantePago.generarPdf(idComprobante));
    }
}
