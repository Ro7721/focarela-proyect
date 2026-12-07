package com.epiis.backfocarela.business;

import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.stereotype.Service;

import com.epiis.backfocarela.dto.request.RequestLogin;
import com.epiis.backfocarela.dto.request.RequestUsuario;
import com.epiis.backfocarela.dto.response.ResponseUsuario;
import com.epiis.backfocarela.model.Usuario;
import com.epiis.backfocarela.repository.UsuarioRepo;
import com.epiis.backfocarela.security.JwtService;
import com.epiis.backfocarela.security.PasswordEncryptor;

@Service
public class BusinessUsuario {
    private static final Pattern CORREO_VALIDO =
            Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Set<String> ROLES_VALIDOS =
            Set.of("ADMIN", "CAJERO", "COCINA");
    private static final int PASSWORD_MINIMA = 8;

    private final UsuarioRepo usuarioRepo;
    private final PasswordEncryptor passwordEncryptor;
    private final AuthenticationManager authenticationManager;
    private final JwtService jwtService;

    public BusinessUsuario(
            UsuarioRepo usuarioRepo,
            PasswordEncryptor passwordEncryptor,
            AuthenticationManager authenticationManager,
            JwtService jwtService) {

        this.usuarioRepo = usuarioRepo;
        this.passwordEncryptor = passwordEncryptor;
        this.authenticationManager = authenticationManager;
        this.jwtService = jwtService;
    }

    public ResponseUsuario mapUsuario(Usuario usuario) {
        ResponseUsuario response = new ResponseUsuario();
        response.setIdUsuario(usuario.getIdUsuario());
        response.setNombre(usuario.getNombre());
        response.setApellido(usuario.getApellido());
        response.setCorreo(usuario.getCorreo());
        response.setRol(usuario.getRol());
        response.setEstado(usuario.getEstado());
        return response;
    }

    // INSERTAR
    public ResponseUsuario insert(RequestUsuario request) {
        validar(request, true);
        String correo = normalizarCorreo(request.getCorreo());

        if (usuarioRepo.existsByCorreoIgnoreCase(correo)) {
            return error("El correo ya está registrado.");
        }

        Usuario usuario = new Usuario();
        usuario.setIdUsuario(UUID.randomUUID().toString());
        usuario.setNombre(request.getNombre().trim());
        usuario.setApellido(request.getApellido().trim());
        usuario.setCorreo(correo);
        usuario.setPassword(passwordEncryptor.encrypt(request.getPassword()));
        usuario.setRol(normalizarRol(request.getRol()));
        usuario.setEstado(request.getEstado() == null ? Boolean.TRUE : request.getEstado());
        usuario.setFechaCreacion(LocalDate.now());

        usuarioRepo.save(usuario);

        ResponseUsuario response = mapUsuario(usuario);
        response.success();
        response.addMessage("Usuario registrado correctamente.");
        return response;
    }

    // LISTAR
    public List<ResponseUsuario> getAll() {
        return usuarioRepo.findAll()
                .stream()
                .map(this::mapUsuario)
                .collect(Collectors.toList());
    }

    // BUSCAR POR ID
    public ResponseUsuario getById(String id) {
        Usuario usuario = usuarioRepo.findById(id).orElse(null);
        if (usuario == null) {
            return error("El usuario no existe.");
        }
        return mapUsuario(usuario);
    }

    // BUSCAR POR NOMBRE
    public List<ResponseUsuario> search(String nombre) {
        return usuarioRepo.findByNombreContainingIgnoreCase(nombre)
                .stream()
                .map(this::mapUsuario)
                .collect(Collectors.toList());
    }

    // ACTUALIZAR
    public ResponseUsuario update(String id, RequestUsuario request) {
        Usuario usuario = usuarioRepo.findById(id).orElse(null);
        if (usuario == null) {
            return error("El usuario no existe.");
        }

        validar(request, false);
        String correo = normalizarCorreo(request.getCorreo());

        usuarioRepo.findByCorreoIgnoreCase(correo)
                .filter(otro -> !otro.getIdUsuario().equals(usuario.getIdUsuario()))
                .ifPresent(otro -> {
                    throw new IllegalArgumentException("El correo ya está registrado por otro usuario.");
                });

        usuario.setNombre(request.getNombre().trim());
        usuario.setApellido(request.getApellido().trim());
        usuario.setCorreo(correo);
        usuario.setRol(normalizarRol(request.getRol()));
        usuario.setEstado(request.getEstado() == null ? usuario.getEstado() : request.getEstado());

        if (request.getPassword() != null && !request.getPassword().isBlank()) {
            usuario.setPassword(passwordEncryptor.encrypt(request.getPassword()));
        }

        usuarioRepo.save(usuario);

        ResponseUsuario response = mapUsuario(usuario);
        response.success();
        response.addMessage("Usuario actualizado correctamente.");
        return response;
    }

    // LOGIN
    public ResponseUsuario login(RequestLogin request) {
        String correo = normalizarCorreo(request.getCorreo());

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(correo, request.getPassword()));
        } catch (AuthenticationException exception) {
            return error("Correo o contraseña incorrectos.");
        }

        Usuario usuario = usuarioRepo.findByCorreoIgnoreCase(correo).orElse(null);
        if (usuario == null || !Boolean.TRUE.equals(usuario.getEstado())) {
            return error("Correo o contraseña incorrectos.");
        }

        ResponseUsuario data = mapUsuario(usuario);
        JwtService.IssuedToken issuedToken = jwtService.issue(
                usuario.getIdUsuario(), usuario.getCorreo(), usuario.getRol());
        data.setToken(issuedToken.value());
        data.setTokenType("Bearer");
        data.setExpiresAt(issuedToken.expiresAt());
        data.success();
        data.addMessage("Inicio de sesión correcto.");
        return data;
    }

    // ELIMINAR
    public void delete(String id) {
        Usuario usuario = usuarioRepo.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Usuario no encontrado."));

        if (Boolean.TRUE.equals(usuario.getEstado()) && esRolAdmin(usuario.getRol())
                && contarAdministradoresActivos() <= 1) {
            throw new IllegalStateException(
                    "Debe permanecer al menos un administrador activo en el sistema.");
        }

        usuarioRepo.delete(usuario);
    }

    private long contarAdministradoresActivos() {
        return usuarioRepo.findAll().stream()
                .filter(usuario -> Boolean.TRUE.equals(usuario.getEstado()))
                .filter(usuario -> esRolAdmin(usuario.getRol()))
                .count();
    }

    private boolean esRolAdmin(String rol) {
        String normalizado = normalizarRol(rol);
        return "ADMIN".equals(normalizado);
    }

    private void validar(RequestUsuario request, boolean esAlta) {
        if (request == null) {
            throw new IllegalArgumentException("Los datos del usuario son obligatorios.");
        }
        if (esVacio(request.getNombre())) {
            throw new IllegalArgumentException("El nombre es obligatorio.");
        }
        if (esVacio(request.getApellido())) {
            throw new IllegalArgumentException("El apellido es obligatorio.");
        }
        if (esVacio(request.getCorreo()) || !CORREO_VALIDO.matcher(request.getCorreo().trim()).matches()) {
            throw new IllegalArgumentException("Ingresa un correo electrónico válido.");
        }
        if (request.getNombre().trim().length() > 100 || request.getApellido().trim().length() > 100) {
            throw new IllegalArgumentException("El nombre y el apellido no deben superar los 100 caracteres.");
        }
        if (request.getCorreo().trim().length() > 150) {
            throw new IllegalArgumentException("El correo no debe superar los 150 caracteres.");
        }
        if (!ROLES_VALIDOS.contains(normalizarRol(request.getRol()))) {
            throw new IllegalArgumentException("El rol debe ser ADMIN, CAJERO o COCINA.");
        }
        if (esAlta || (request.getPassword() != null && !request.getPassword().isBlank())) {
            if (request.getPassword() == null || request.getPassword().length() < PASSWORD_MINIMA) {
                throw new IllegalArgumentException(
                        "La contraseña debe tener al menos " + PASSWORD_MINIMA + " caracteres.");
            }
        }
    }

    private boolean esVacio(String valor) {
        return valor == null || valor.isBlank();
    }

    private String normalizarCorreo(String correo) {
        return correo == null ? "" : correo.trim().toLowerCase(Locale.ROOT);
    }

    private String normalizarRol(String rol) {
        if (rol == null) {
            return "";
        }
        String normalizado = rol.trim().toUpperCase(Locale.ROOT).replace("ADMINISTRADOR", "ADMIN");
        return normalizado.startsWith("ROLE_")
                ? normalizado.substring("ROLE_".length())
                : normalizado;
    }

    private ResponseUsuario error(String mensaje) {
        ResponseUsuario response = new ResponseUsuario();
        response.error();
        response.addMessage(mensaje);
        return response;
    }
}
