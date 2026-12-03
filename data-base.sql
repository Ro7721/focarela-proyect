
CREATE SCHEMA IF NOT EXISTS `focarela` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci ;
USE `focarela` ;

-- -----------------------------------------------------
-- Table `focarela`.`usuario`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`usuario` (
  `idUsuario` CHAR(36) NOT NULL,
  `nombre` VARCHAR(255) NULL DEFAULT NULL,
  `apellido` VARCHAR(255) NULL DEFAULT NULL,
  `correo` VARCHAR(255) NULL DEFAULT NULL,
  `password` VARCHAR(255) NOT NULL,
  `rol` VARCHAR(255) NULL DEFAULT NULL,
  `estado` TINYINT(1) NOT NULL DEFAULT '1',
  `fecha_creacion` DATE NULL DEFAULT NULL,
  PRIMARY KEY (`idUsuario`),
  UNIQUE INDEX `correo` (`correo` ASC) VISIBLE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`caja`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`caja` (
  `idCaja` VARCHAR(255) NOT NULL,
  `idUsuario` CHAR(36) NOT NULL,
  `fecha` DATE NOT NULL,
  `totalIngresos` DOUBLE NULL DEFAULT NULL,
  `totalEgresos` DOUBLE NULL DEFAULT NULL,
  `saldoFinal` DOUBLE NULL DEFAULT NULL,
  `estado` TINYINT(1) NULL DEFAULT '1',
  PRIMARY KEY (`idCaja`),
  INDEX `fk_caja_usuario` (`idUsuario` ASC) VISIBLE,
  CONSTRAINT `fk_caja_usuario`
    FOREIGN KEY (`idUsuario`)
    REFERENCES `focarela`.`usuario` (`idUsuario`)
    ON DELETE CASCADE
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`categoriagasto`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`categoriagasto` (
  `idCategoriaGasto` CHAR(36) NOT NULL,
  `nombre` VARCHAR(255) NULL DEFAULT NULL,
  `descripcion` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`idCategoriaGasto`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`categoriaproducto`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`categoriaproducto` (
  `idCategoria` CHAR(36) NOT NULL,
  `nombre` VARCHAR(255) NULL DEFAULT NULL,
  `descripcion` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`idCategoria`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`cliente`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`cliente` (
  `idCliente` CHAR(36) NOT NULL,
  `nombre` VARCHAR(255) NULL DEFAULT NULL,
  `telefono` VARCHAR(255) NULL DEFAULT NULL,
  `correo` VARCHAR(255) NULL DEFAULT NULL,
  `direccion` VARCHAR(255) NULL DEFAULT NULL,
  `dni` VARCHAR(255) NULL DEFAULT NULL,
  `referencia` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`idCliente`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`pedido`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`pedido` (
  `idPedido` CHAR(36) NOT NULL,
  `numeroPedido` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  `idCliente` CHAR(36) NOT NULL,
  `idUsuario` CHAR(36) NULL DEFAULT NULL,
  `fecha` DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  `estado` VARCHAR(30) NOT NULL,
  `metodoPago` VARCHAR(50) NULL DEFAULT NULL,
  `nota` VARCHAR(255) NULL DEFAULT NULL,
  `tipoEntrega` VARCHAR(50) NULL DEFAULT NULL,
  `total` DOUBLE NOT NULL,
  PRIMARY KEY (`idPedido`),
  UNIQUE INDEX `uq_pedido_numero` (`numeroPedido` ASC) VISIBLE,
  INDEX `fk_pedido_cliente` (`idCliente` ASC) VISIBLE,
  INDEX `fk_pedido_usuario` (`idUsuario` ASC) VISIBLE,
  CONSTRAINT `fk_pedido_cliente`
    FOREIGN KEY (`idCliente`)
    REFERENCES `focarela`.`cliente` (`idCliente`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_pedido_usuario`
    FOREIGN KEY (`idUsuario`)
    REFERENCES `focarela`.`usuario` (`idUsuario`)
    ON DELETE CASCADE
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`venta`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`venta` (
  `idVenta` CHAR(36) NOT NULL,
  `idPedido` CHAR(36) NOT NULL,
  `fechaVenta` DATE NULL DEFAULT NULL,
  `total` DOUBLE NULL DEFAULT NULL,
  `metodoPago` VARCHAR(255) NULL DEFAULT NULL,
  `estadoPago` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`idVenta`),
  INDEX `fk_venta_pedido` (`idPedido` ASC) VISIBLE,
  CONSTRAINT `fk_venta_pedido`
    FOREIGN KEY (`idPedido`)
    REFERENCES `focarela`.`pedido` (`idPedido`)
    ON DELETE CASCADE
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`comprobante_pago`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`comprobante_pago` (
  `idComprobante` CHAR(36) NOT NULL,
  `numeroComprobante` VARCHAR(60) NOT NULL,
  `tipoComprobante` VARCHAR(20) NOT NULL,
  `idVenta` CHAR(36) NOT NULL,
  `nombreCliente` VARCHAR(150) NOT NULL,
  `tipoDocumento` VARCHAR(20) NOT NULL,
  `numeroDocumento` VARCHAR(20) NOT NULL,
  `fechaEmision` DATETIME NOT NULL,
  PRIMARY KEY (`idComprobante`),
  UNIQUE INDEX `numeroComprobante` (`numeroComprobante` ASC) VISIBLE,
  UNIQUE INDEX `idVenta` (`idVenta` ASC) VISIBLE,
  CONSTRAINT `fk_comprobante_venta`
    FOREIGN KEY (`idVenta`)
    REFERENCES `focarela`.`venta` (`idVenta`)
    ON DELETE RESTRICT
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`configuracion`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`configuracion` (
  `idConfiguracion` VARCHAR(255) NOT NULL,
  `clave` VARCHAR(255) NULL DEFAULT NULL,
  `valor` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`idConfiguracion`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`producto`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`producto` (
  `idProducto` CHAR(36) NOT NULL,
  `idCategoria` CHAR(36) NOT NULL,
  `nombre` VARCHAR(255) NULL DEFAULT NULL,
  `descripcion` VARCHAR(255) NULL DEFAULT NULL,
  `precio` DECIMAL(38,2) NULL DEFAULT NULL,
  `imagen` LONGTEXT NULL DEFAULT NULL,
  `estado` TINYINT(1) NULL DEFAULT '1',
  PRIMARY KEY (`idProducto`),
  INDEX `fk_producto_categoria` (`idCategoria` ASC) VISIBLE,
  CONSTRAINT `fk_producto_categoria`
    FOREIGN KEY (`idCategoria`)
    REFERENCES `focarela`.`categoriaproducto` (`idCategoria`)
    ON DELETE CASCADE
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`detallepedido`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`detallepedido` (
  `idDetalle` VARCHAR(255) NOT NULL,
  `idPedido` CHAR(36) NOT NULL,
  `idProducto` CHAR(36) NOT NULL,
  `cantidad` INT NOT NULL,
  PRIMARY KEY (`idDetalle`),
  INDEX `fk_detallepedido_pedido` (`idPedido` ASC) VISIBLE,
  INDEX `fk_detallepedido_producto` (`idProducto` ASC) VISIBLE,
  CONSTRAINT `fk_detallepedido_pedido`
    FOREIGN KEY (`idPedido`)
    REFERENCES `focarela`.`pedido` (`idPedido`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_detallepedido_producto`
    FOREIGN KEY (`idProducto`)
    REFERENCES `focarela`.`producto` (`idProducto`)
    ON DELETE CASCADE
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`detalleventa`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`detalleventa` (
  `idDetalleVenta` VARCHAR(255) NOT NULL,
  `idVenta` CHAR(36) NOT NULL,
  `idProducto` CHAR(36) NOT NULL,
  `cantidad` INT NOT NULL,
  `precio_unitario` DOUBLE NULL DEFAULT NULL,
  `subtotal` DOUBLE NULL DEFAULT NULL,
  PRIMARY KEY (`idDetalleVenta`),
  INDEX `fk_detalleventa_venta` (`idVenta` ASC) VISIBLE,
  INDEX `fk_detalleventa_producto` (`idProducto` ASC) VISIBLE,
  CONSTRAINT `fk_detalleventa_producto`
    FOREIGN KEY (`idProducto`)
    REFERENCES `focarela`.`producto` (`idProducto`)
    ON DELETE CASCADE
    ON UPDATE CASCADE,
  CONSTRAINT `fk_detalleventa_venta`
    FOREIGN KEY (`idVenta`)
    REFERENCES `focarela`.`venta` (`idVenta`)
    ON DELETE CASCADE
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`gasto`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`gasto` (
  `idGasto` VARCHAR(255) NOT NULL,
  `idCategoriaGasto` CHAR(36) NOT NULL,
  `monto` DOUBLE NULL DEFAULT NULL,
  `fecha` DATE NOT NULL,
  `descripcion` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`idGasto`),
  INDEX `fk_gasto_categoria` (`idCategoriaGasto` ASC) VISIBLE,
  CONSTRAINT `fk_gasto_categoria`
    FOREIGN KEY (`idCategoriaGasto`)
    REFERENCES `focarela`.`categoriagasto` (`idCategoriaGasto`)
    ON DELETE CASCADE
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`inventario`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`inventario` (
  `idInventario` CHAR(36) NOT NULL,
  `nombre_insumo` VARCHAR(100) NOT NULL,
  `cantidad` DECIMAL(38,2) NOT NULL,
  `unidad_medida` VARCHAR(20) NOT NULL,
  `stock_minimo` DECIMAL(38,2) NOT NULL,
  PRIMARY KEY (`idInventario`))
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`movimientoinventario`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`movimientoinventario` (
  `idMovimiento` VARCHAR(255) NOT NULL,
  `idInventario` CHAR(36) NOT NULL,
  `tipo_movimiento` ENUM('ENTRADA', 'SALIDA') NOT NULL,
  `cantidad` INT NOT NULL,
  `fecha` DATE NULL DEFAULT NULL,
  `observacion` VARCHAR(255) NULL DEFAULT NULL,
  PRIMARY KEY (`idMovimiento`),
  INDEX `fk_movimiento_inventario` (`idInventario` ASC) VISIBLE,
  CONSTRAINT `fk_movimiento_inventario`
    FOREIGN KEY (`idInventario`)
    REFERENCES `focarela`.`inventario` (`idInventario`)
    ON DELETE CASCADE
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


-- -----------------------------------------------------
-- Table `focarela`.`reporte`
-- -----------------------------------------------------
CREATE TABLE IF NOT EXISTS `focarela`.`reporte` (
  `idReporte` CHAR(36) NOT NULL,
  `idUsuario` CHAR(36) NOT NULL,
  `tipo` VARCHAR(50) NOT NULL,
  `fechaInicio` DATE NOT NULL,
  `fechaFin` DATE NOT NULL,
  `fechaGeneracion` DATETIME NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`idReporte`),
  INDEX `fk_reporte_usuario` (`idUsuario` ASC) VISIBLE,
  CONSTRAINT `fk_reporte_usuario`
    FOREIGN KEY (`idUsuario`)
    REFERENCES `focarela`.`usuario` (`idUsuario`)
    ON DELETE CASCADE
    ON UPDATE CASCADE)
ENGINE = InnoDB
DEFAULT CHARACTER SET = utf8mb4
COLLATE = utf8mb4_0900_ai_ci;


SET SQL_MODE=@OLD_SQL_MODE;
SET FOREIGN_KEY_CHECKS=@OLD_FOREIGN_KEY_CHECKS;
SET UNIQUE_CHECKS=@OLD_UNIQUE_CHECKS;
