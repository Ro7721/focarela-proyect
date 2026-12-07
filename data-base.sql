-- ============================================================
-- Esquema de base de datos Focarela
-- Motor: MySQL 8+
-- Uso: crear la base desde cero con este script antes de iniciar
--      el backend (spring.jpa.hibernate.ddl-auto = none).
-- ============================================================

CREATE DATABASE IF NOT EXISTS focarela
    CHARACTER SET utf8mb4
    COLLATE utf8mb4_unicode_ci;

USE focarela;

-- ===========================
-- TABLA USUARIO
-- ===========================

CREATE TABLE Usuario (
    idUsuario CHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    apellido VARCHAR(100) NOT NULL,
    correo VARCHAR(150) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    rol VARCHAR(50) NOT NULL,
    estado BOOLEAN DEFAULT TRUE,
    fecha_creacion DATE DEFAULT (CURRENT_DATE)
);

-- ===========================
-- TABLA CLIENTE
-- ===========================

CREATE TABLE Cliente (
    idCliente CHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    telefono VARCHAR(20),
    correo VARCHAR(150),
    direccion VARCHAR(200),
    INDEX idx_cliente_telefono (telefono)
);

-- ===========================
-- CATEGORIA PRODUCTO
-- ===========================

CREATE TABLE CategoriaProducto (
    idCategoria CHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT
);

-- ===========================
-- PRODUCTO
-- ===========================

CREATE TABLE Producto (
    idProducto CHAR(36) PRIMARY KEY,
    idCategoria CHAR(36) NOT NULL,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT,
    precio DECIMAL(10,2) NOT NULL,
    -- La imagen se guarda como URL o base64; el modelo la declara LONGTEXT.
    imagen LONGTEXT,
    estado BOOLEAN DEFAULT TRUE,

    INDEX idx_producto_categoria_estado (idCategoria, estado),

    CONSTRAINT fk_producto_categoria
        FOREIGN KEY (idCategoria)
        REFERENCES CategoriaProducto(idCategoria)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- INVENTARIO
-- ===========================

CREATE TABLE Inventario (
    idInventario CHAR(36) PRIMARY KEY,
    nombre_insumo VARCHAR(100) NOT NULL,
    cantidad DECIMAL(10,2) NOT NULL,
    unidad_medida VARCHAR(50) NOT NULL,
    stock_minimo DECIMAL(10,2) NOT NULL DEFAULT 0
);

-- ===========================
-- MOVIMIENTO INVENTARIO
-- ===========================

CREATE TABLE MovimientoInventario (
    idMovimiento CHAR(36) PRIMARY KEY,
    idInventario CHAR(36) NOT NULL,
    tipo_movimiento ENUM('ENTRADA','SALIDA') NOT NULL,
    cantidad INT NOT NULL,
    fecha DATE NOT NULL DEFAULT (CURRENT_DATE),
    observacion TEXT,

    INDEX idx_movimiento_inventario_fecha (idInventario, fecha),

    CONSTRAINT fk_movimiento_inventario
        FOREIGN KEY (idInventario)
        REFERENCES Inventario(idInventario)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- PEDIDO
-- ===========================

CREATE TABLE IF NOT EXISTS idempotencia_pedido_publico (
    clave CHAR(36) PRIMARY KEY,
    huella CHAR(64) NOT NULL,
    vence_en DATETIME(6) NOT NULL,
    codigo CHAR(36) NULL,
    estado VARCHAR(30) NULL,
    total DECIMAL(12,2) NULL,
    INDEX idx_idempotencia_vence (vence_en)
) ENGINE=InnoDB;

CREATE TABLE Pedido (
    idPedido CHAR(36) PRIMARY KEY,
    idCliente CHAR(36) NOT NULL,
    idUsuario CHAR(36) NULL,
    fecha DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    estado VARCHAR(30) NOT NULL,
    tipoEntrega VARCHAR(30),
    metodoPago VARCHAR(50),
    referencia VARCHAR(200),
    numOrden INT,

    INDEX idx_pedido_fecha_estado (fecha, estado),
    INDEX idx_pedido_cliente (idCliente),
    INDEX idx_pedido_usuario (idUsuario),

    CONSTRAINT fk_pedido_cliente
        FOREIGN KEY (idCliente)
        REFERENCES Cliente(idCliente)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_pedido_usuario
        FOREIGN KEY (idUsuario)
        REFERENCES Usuario(idUsuario)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- CORRELATIVO DIARIO DE PEDIDOS
-- Necesario para generar numOrden por día.
-- ===========================

CREATE TABLE correlativo_pedido_diario (
    fecha DATE PRIMARY KEY,
    ultimoNumero INT NOT NULL DEFAULT 0
);

-- ===========================
-- DETALLE PEDIDO
-- ===========================

CREATE TABLE DetallePedido (
    idDetalle CHAR(36) PRIMARY KEY,
    idPedido CHAR(36) NOT NULL,
    idProducto CHAR(36) NOT NULL,
    cantidad INT NOT NULL,
    -- Copia del precio del producto al momento del pedido. Evita que cambios
    -- posteriores de precio alteren pedidos ya registrados.
    precioUnitario DECIMAL(10,2) NOT NULL,

    INDEX idx_detallepedido_pedido (idPedido),

    CONSTRAINT fk_detallepedido_pedido
        FOREIGN KEY (idPedido)
        REFERENCES Pedido(idPedido)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_detallepedido_producto
        FOREIGN KEY (idProducto)
        REFERENCES Producto(idProducto)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- VENTA
-- ===========================

CREATE TABLE Venta (
    idVenta CHAR(36) PRIMARY KEY,
    idPedido CHAR(36) NOT NULL,
    fechaVenta DATE NOT NULL DEFAULT (CURRENT_DATE),
    total DECIMAL(10,2) NOT NULL,
    metodoPago VARCHAR(50) NOT NULL,
    estadoPago VARCHAR(30) NOT NULL DEFAULT 'PENDIENTE',

    INDEX idx_venta_fecha_estado (fechaVenta, estadoPago),
    INDEX idx_venta_pedido (idPedido),

    CONSTRAINT fk_venta_pedido
        FOREIGN KEY (idPedido)
        REFERENCES Pedido(idPedido)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- DETALLE VENTA
-- El nombre debe coincidir con @Table(name = "detalleVenta").
-- ===========================

CREATE TABLE detalleVenta (
    idDetalleVenta CHAR(36) PRIMARY KEY,
    idVenta CHAR(36) NOT NULL,
    idProducto CHAR(36) NOT NULL,
    cantidad INT NOT NULL,
    precio_unitario DECIMAL(10,2) NOT NULL,
    subtotal DECIMAL(10,2) NOT NULL,

    INDEX idx_detalleventa_venta (idVenta),

    CONSTRAINT fk_detalleventa_venta
        FOREIGN KEY (idVenta)
        REFERENCES Venta(idVenta)
        ON UPDATE CASCADE
        ON DELETE CASCADE,

    CONSTRAINT fk_detalleventa_producto
        FOREIGN KEY (idProducto)
        REFERENCES Producto(idProducto)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- CATEGORIA GASTO
-- ===========================

CREATE TABLE CategoriaGasto (
    idCategoriaGasto CHAR(36) PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    descripcion TEXT
);

-- ===========================
-- GASTO
-- ===========================

CREATE TABLE Gasto (
    idGasto CHAR(36) PRIMARY KEY,
    idCategoriaGasto CHAR(36) NOT NULL,
    monto DECIMAL(10,2) NOT NULL,
    fecha DATE NOT NULL,
    descripcion TEXT,

    INDEX idx_gasto_fecha (fecha),

    CONSTRAINT fk_gasto_categoria
        FOREIGN KEY (idCategoriaGasto)
        REFERENCES CategoriaGasto(idCategoriaGasto)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- CAJA
-- ===========================

CREATE TABLE Caja (
    idCaja CHAR(36) PRIMARY KEY,
    idUsuario CHAR(36) NOT NULL,
    fecha DATE NOT NULL,
    totalIngresos DECIMAL(10,2) DEFAULT 0,
    totalEgresos DECIMAL(10,2) DEFAULT 0,
    saldoFinal DECIMAL(10,2) DEFAULT 0,
    estado BOOLEAN DEFAULT TRUE,

    INDEX idx_caja_fecha (fecha),

    CONSTRAINT fk_caja_usuario
        FOREIGN KEY (idUsuario)
        REFERENCES Usuario(idUsuario)
        ON UPDATE CASCADE
        ON DELETE CASCADE
);

-- ===========================
-- COMPROBANTE DE PAGO
-- ===========================

CREATE TABLE comprobante_pago (
    idComprobante CHAR(36) PRIMARY KEY,
    numeroComprobante VARCHAR(60) NOT NULL UNIQUE,
    tipoComprobante VARCHAR(20) NOT NULL,
    idVenta CHAR(36) NOT NULL UNIQUE,
    nombreCliente VARCHAR(150) NOT NULL,
    tipoDocumento VARCHAR(20) NOT NULL,
    numeroDocumento VARCHAR(20) NOT NULL,
    fechaEmision DATETIME NOT NULL,

    CONSTRAINT fk_comprobante_venta
        FOREIGN KEY (idVenta)
        REFERENCES Venta(idVenta)
        ON UPDATE CASCADE
        ON DELETE RESTRICT
);

-- ============================================================
-- MIGRACION PARA BASES EXISTENTES
-- Ejecutar solo si la base ya tenía el esquema anterior.
-- ============================================================
-- ALTER TABLE Pedido
--     ADD COLUMN tipoEntrega VARCHAR(30) NULL,
--     ADD COLUMN metodoPago VARCHAR(50) NULL,
--     ADD COLUMN referencia VARCHAR(200) NULL,
--     ADD COLUMN numOrden INT NULL;
--
-- ALTER TABLE DetallePedido
--     ADD COLUMN precioUnitario DECIMAL(10,2) NOT NULL DEFAULT 0;
--
-- ALTER TABLE Usuario
--     MODIFY COLUMN fecha_creacion DATE NULL;
--
-- ALTER TABLE Producto
--     MODIFY COLUMN imagen LONGTEXT NULL;
--
-- CREATE TABLE IF NOT EXISTS correlativo_pedido_diario (
--     fecha DATE PRIMARY KEY,
--     ultimoNumero INT NOT NULL DEFAULT 0
-- );
--
-- RENAME TABLE DetalleVenta TO detalleVenta;

-- ============================================================
-- DATOS INICIALES (opcional)
-- Crea un administrador con la contraseña hasheada por la aplicación
-- o inserta el usuario desde el endpoint protegido con un ADMIN existente.
-- No se incluyen contraseñas en texto plano en este archivo.
-- ============================================================
