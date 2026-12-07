package com.epiis.backfocarela.business;

import java.math.BigDecimal;
import java.util.List;
import java.util.UUID;
import java.util.stream.Collectors;

import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestProducto;
import com.epiis.backfocarela.dto.response.ResponseProducto;
import com.epiis.backfocarela.message.GenericResponse;
import com.epiis.backfocarela.model.Categoria;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.repository.CategoriaRepo;
import com.epiis.backfocarela.repository.ProductoRepo;

@Service
public class BusinessProducto {
    private final ProductoRepo productoRepo;
    private final CategoriaRepo categoriaRepo;

    public BusinessProducto(ProductoRepo productoRepo, CategoriaRepo categoriaRepo) {
        this.productoRepo = productoRepo;
        this.categoriaRepo = categoriaRepo;
    }

    // INSERTAR
    public ResponseProducto insert(RequestProducto request) {
        if (request == null || esVacio(request.getNombre())) {
            return error("El nombre del producto es obligatorio.");
        }
        if (request.getPrecio() == null || request.getPrecio().compareTo(BigDecimal.ZERO) < 0) {
            return error("El precio del producto debe ser mayor o igual a cero.");
        }

        Categoria categoria = categoriaRepo.findById(request.getIdCategoria()).orElse(null);
        if (categoria == null) {
            return error("La categoría no existe.");
        }

        Producto producto = new Producto();
        producto.setIdProducto(UUID.randomUUID().toString());
        producto.setCategoria(categoria);
        producto.setNombre(request.getNombre().trim());
        producto.setDescripcion(request.getDescripcion());
        producto.setPrecio(request.getPrecio());
        producto.setImagen(request.getImagen());
        producto.setEstado(request.getEstado() == null ? Boolean.TRUE : request.getEstado());

        productoRepo.save(producto);
        return mapProducto(producto);
    }

    public ResponseProducto mapProducto(Producto producto) {
        ResponseProducto response = new ResponseProducto();
        response.success();

        response.setIdProducto(producto.getIdProducto());
        if (producto.getCategoria() != null) {
            response.setIdCategoria(producto.getCategoria().getIdCategoria());
            response.setCategoriaNombre(producto.getCategoria().getNombre());
        }
        response.setNombre(producto.getNombre());
        response.setDescripcion(producto.getDescripcion());
        response.setPrecio(producto.getPrecio());
        response.setImagen(producto.getImagen());
        response.setEstado(producto.getEstado());

        return response;
    }

    public List<ResponseProducto> getAll() {
        return productoRepo.findAll()
                .stream()
                .map(this::mapProducto)
                .collect(Collectors.toList());
    }

    public List<ResponseProducto> getPublicAll() {
        return productoRepo.findByEstadoTrue().stream()
                .map(this::mapProducto)
                .collect(Collectors.toList());
    }

    public ResponseProducto getById(String id) {
        Producto producto = productoRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado."));
        return mapProducto(producto);
    }

    public ResponseProducto getPublicById(String id) {
        Producto producto = productoRepo.findById(id)
                .filter(p -> Boolean.TRUE.equals(p.getEstado()))
                .orElseThrow(() -> new java.util.NoSuchElementException("Producto no encontrado."));
        return mapProducto(producto);
    }

    public List<ResponseProducto> search(String nombre) {
        return productoRepo.findByNombreContainingIgnoreCase(nombre)
                .stream()
                .map(this::mapProducto)
                .collect(Collectors.toList());
    }

    public List<ResponseProducto> searchPublic(String nombre) {
        return productoRepo.findByNombreContainingIgnoreCaseAndEstadoTrue(nombre)
                .stream().map(this::mapProducto).collect(Collectors.toList());
    }

    public List<ResponseProducto> getByCategoria(String idCategoria) {
        return productoRepo.findByCategoria_IdCategoria(idCategoria)
                .stream()
                .map(this::mapProducto)
                .collect(Collectors.toList());
    }

    public List<ResponseProducto> getPublicByCategoria(String idCategoria) {
        return productoRepo.findByCategoria_IdCategoriaAndEstadoTrue(idCategoria)
                .stream().map(this::mapProducto).collect(Collectors.toList());
    }

    public ResponseProducto update(String id, RequestProducto request) {
        Producto producto = productoRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado."));

        if (request == null || esVacio(request.getNombre())) {
            return error("El nombre del producto es obligatorio.");
        }
        if (request.getPrecio() == null || request.getPrecio().compareTo(BigDecimal.ZERO) < 0) {
            return error("El precio del producto debe ser mayor o igual a cero.");
        }

        Categoria categoria = categoriaRepo.findById(request.getIdCategoria())
                .orElseThrow(() -> new IllegalArgumentException("La categoría no existe."));

        producto.setCategoria(categoria);
        producto.setNombre(request.getNombre().trim());
        producto.setDescripcion(request.getDescripcion());
        producto.setPrecio(request.getPrecio());
        producto.setImagen(request.getImagen());
        producto.setEstado(request.getEstado() == null ? producto.getEstado() : request.getEstado());

        productoRepo.save(producto);
        return mapProducto(producto);
    }

    // FR17: baja lógica e idempotente del catálogo.
    public GenericResponse delete(String id) {
        GenericResponse response = new GenericResponse();

        Producto producto = productoRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Producto no encontrado."));

        boolean yaInactivo = Boolean.FALSE.equals(producto.getEstado());

        producto.setEstado(false);
        productoRepo.save(producto);

        response.success();
        response.addMessage(yaInactivo
                ? "El producto ya se encuentra en baja lógica."
                : "Producto eliminado correctamente.");
        return response;
    }

    private boolean esVacio(String valor) {
        return valor == null || valor.isBlank();
    }

    private ResponseProducto error(String mensaje) {
        ResponseProducto response = new ResponseProducto();
        response.error();
        response.addMessage(mensaje);
        return response;
    }
}
