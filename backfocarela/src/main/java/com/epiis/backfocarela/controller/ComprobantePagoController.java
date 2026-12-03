package com.epiis.backfocarela.controller;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import java.util.List;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.epiis.backfocarela.business.BusinessComprobantePago;
import com.epiis.backfocarela.dto.response.ResponseComprobantePago;

@RestController
@RequestMapping(path = "comprobante")
public class ComprobantePagoController {
    private final BusinessComprobantePago businessComprobantePago;

    public ComprobantePagoController(BusinessComprobantePago businessComprobantePago) {
        this.businessComprobantePago = businessComprobantePago;
    }

    @GetMapping(path = "listar")
    public ResponseEntity<List<ResponseComprobantePago>> listar() {
        return ResponseEntity.ok(businessComprobantePago.getAll());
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
        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION,
                        ContentDisposition.builder(disposition)
                                .filename("comprobante-" + idComprobante + ".pdf")
                                .build()
                                .toString())
                .body(businessComprobantePago.generarPdf(idComprobante));
    }
}
