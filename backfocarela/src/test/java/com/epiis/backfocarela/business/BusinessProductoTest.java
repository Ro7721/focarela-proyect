package com.epiis.backfocarela.business;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import com.epiis.backfocarela.message.GenericResponse;
import com.epiis.backfocarela.model.Producto;
import com.epiis.backfocarela.repository.CategoriaRepo;
import com.epiis.backfocarela.repository.ProductoRepo;

@ExtendWith(MockitoExtension.class)
class BusinessProductoTest {

    private static final String ID_PRODUCTO = "producto-002";

    @Mock
    private ProductoRepo productoRepo;

    @Mock
    private CategoriaRepo categoriaRepo;

    @InjectMocks
    private BusinessProducto businessProducto;

    private Producto producto;

    @BeforeEach
    void setUp() {
        producto = new Producto();
        producto.setIdProducto(ID_PRODUCTO);
        producto.setNombre("Manzana");
        producto.setEstado(true);
    }

    @Test
    @DisplayName("FR17: debe realizar la baja lógica de un producto activo")
    void delete_cuandoProductoExiste_desactivaGuardaYRetornaExito() {
        when(productoRepo.findById(ID_PRODUCTO)).thenReturn(Optional.of(producto));

        GenericResponse response = businessProducto.delete(ID_PRODUCTO);

        assertFalse(producto.getEstado());
        assertEquals("success", response.getType());
        System.out.println("Tipo: " + response.getType());
        assertEquals(1, response.getListMessage().size());
        assertEquals("Producto eliminado correctamente.", response.getListMessage().get(0));
        System.out.println("Mensaje: " + response.getListMessage().get(0));
        verify(productoRepo).save(producto);
        verify(productoRepo).findById(ID_PRODUCTO);
    }

    @Test
    @DisplayName("FR17: debe mantener inactivo un producto que ya fue dado de baja")
    void delete_cuandoProductoYaEstaInactivo_mantieneBajaLogica() {
        producto.setEstado(false);
        when(productoRepo.findById(ID_PRODUCTO)).thenReturn(Optional.of(producto));

        GenericResponse response = businessProducto.delete(ID_PRODUCTO);

        assertFalse(producto.getEstado());
        assertEquals("success", response.getType());
        System.out.println("Tipo: " + response.getType());
        assertEquals(1, response.getListMessage().size());
        assertEquals("El producto ya se encuentra en baja lógica.", response.getListMessage().get(0));
        System.out.println("Mensaje: " + response.getListMessage().get(0));
        verify(productoRepo).save(producto);
        verify(productoRepo).findById(ID_PRODUCTO);
    }

    @Test
    @DisplayName("FR17: debe fallar si el producto no existe")
    void delete_cuandoProductoNoExiste_lanzaExcepcionYNoGuarda() {
        when(productoRepo.findById(ID_PRODUCTO)).thenReturn(Optional.empty());

        RuntimeException exception = assertThrows(
                RuntimeException.class,
                () -> businessProducto.delete(ID_PRODUCTO));

        assertEquals("Producto no encontrado.", exception.getMessage());
        System.out.println("Mensaje: " + exception.getMessage());
        verify(productoRepo).findById(ID_PRODUCTO);
        verify(productoRepo, never()).save(org.mockito.ArgumentMatchers.any(Producto.class));
    }
}
