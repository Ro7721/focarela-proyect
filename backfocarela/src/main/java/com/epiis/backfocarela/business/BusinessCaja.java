package com.epiis.backfocarela.business;

import java.sql.Date;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestCaja;
import com.epiis.backfocarela.dto.response.ResponseCaja;
import com.epiis.backfocarela.model.Caja;
import com.epiis.backfocarela.model.Usuario;
import com.epiis.backfocarela.repository.CajaRepo;
import com.epiis.backfocarela.repository.UsuarioRepo;

@Service
public class BusinessCaja {
    private final CajaRepo cajaRepo;
    private final UsuarioRepo usuarioRepo;

    public BusinessCaja(CajaRepo cajaRepo, UsuarioRepo usuarioRepo) {
        this.cajaRepo = cajaRepo;
        this.usuarioRepo = usuarioRepo;
    }

    private ResponseCaja mapCaja(Caja caja) {
        ResponseCaja response = new ResponseCaja();
        response.success();
        response.setIdCaja(caja.getIdCaja());
        response.setIdUsuario(caja.getUsuario().getIdUsuario());
        response.setUsuarioNombre(caja.getUsuario().getNombre() + " " + caja.getUsuario().getApellido());
        response.setFecha(caja.getFecha());
        response.setTotalIngresos(caja.getTotalIngresos());
        response.setTotalEgresos(caja.getTotalEgresos());
        response.setSaldoFinal(caja.getSaldoFinal());
        response.setEstado(caja.getEstado());
        return response;
    }

    // INSERTAR
    public ResponseCaja insert(RequestCaja request) {
        Usuario usuario = usuarioRepo.findById(request.getIdUsuario()).orElse(null);
        if (usuario == null) {
            ResponseCaja response = new ResponseCaja();
            response.error();
            response.addMessage("El usuario no existe.");
            return response;
        }

        Caja caja = new Caja();
        caja.setIdCaja(UUID.randomUUID().toString());
        caja.setUsuario(usuario);
        caja.setFecha(request.getFecha());
        caja.setTotalIngresos(request.getTotalIngresos());
        caja.setTotalEgresos(request.getTotalEgresos());
        caja.setSaldoFinal(request.getSaldoFinal());
        caja.setEstado(request.getEstado());

        cajaRepo.save(caja);

        ResponseCaja response = mapCaja(caja);
        response.addMessage("Caja registrada correctamente.");
        return response;
    }

    // LISTAR TODOS
    public List<ResponseCaja> getAll() {
        return cajaRepo.findAll()
                .stream()
                .map(this::mapCaja)
                .collect(Collectors.toList());
    }

    // BUSCAR POR ID
    public ResponseCaja getById(String id) {
        Caja caja = cajaRepo.findById(id).orElse(null);
        if (caja == null) {
            ResponseCaja response = new ResponseCaja();
            response.error();
            response.addMessage("La caja no existe.");
            return response;
        }
        return mapCaja(caja);
    }

    // BUSCAR POR USUARIO
    public List<ResponseCaja> searchByUsuario(String idUsuario) {
        return cajaRepo.findByUsuario_IdUsuario(idUsuario)
                .stream()
                .map(this::mapCaja)
                .collect(Collectors.toList());
    }

    // BUSCAR POR ESTADO
    public List<ResponseCaja> searchByEstado(Boolean estado) {
        return cajaRepo.findByEstado(estado)
                .stream()
                .map(this::mapCaja)
                .collect(Collectors.toList());
    }

    // BUSCAR POR RANGO DE FECHA
    public List<ResponseCaja> searchByFecha(Date desde, Date hasta) {
        return cajaRepo.findByFechaBetween(desde, hasta)
                .stream()
                .map(this::mapCaja)
                .collect(Collectors.toList());
    }

    // ACTUALIZAR
    public ResponseCaja update(String id, RequestCaja request) {
        Caja caja = cajaRepo.findById(id).orElse(null);
        if (caja == null) {
            ResponseCaja response = new ResponseCaja();
            response.error();
            response.addMessage("La caja no existe.");
            return response;
        }

        Usuario usuario = usuarioRepo.findById(request.getIdUsuario()).orElse(null);
        if (usuario == null) {
            ResponseCaja response = new ResponseCaja();
            response.error();
            response.addMessage("El usuario no existe.");
            return response;
        }

        caja.setUsuario(usuario);
        caja.setFecha(request.getFecha());
        caja.setTotalIngresos(request.getTotalIngresos());
        caja.setTotalEgresos(request.getTotalEgresos());
        caja.setSaldoFinal(request.getSaldoFinal());
        caja.setEstado(request.getEstado());

        cajaRepo.save(caja);

        ResponseCaja response = mapCaja(caja);
        response.addMessage("Caja actualizada correctamente.");
        return response;
    }

    // CERRAR CAJA (cambio de estado a false)
    public ResponseCaja cerrarCaja(String id) {
        Caja caja = cajaRepo.findById(id).orElse(null);
        if (caja == null) {
            ResponseCaja response = new ResponseCaja();
            response.error();
            response.addMessage("La caja no existe.");
            return response;
        }

        caja.setEstado(false);
        cajaRepo.save(caja);

        ResponseCaja response = mapCaja(caja);
        response.addMessage("Caja cerrada correctamente.");
        return response;
    }

    // ELIMINAR
    public void delete(String id) {
        Caja caja = cajaRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Caja no encontrada."));
        cajaRepo.delete(caja);
    }
}
