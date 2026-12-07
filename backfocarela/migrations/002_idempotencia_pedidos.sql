CREATE TABLE IF NOT EXISTS idempotencia_pedido_publico (
    clave CHAR(36) PRIMARY KEY,
    huella CHAR(64) NOT NULL,
    vence_en DATETIME(6) NOT NULL,
    codigo CHAR(36) NULL,
    estado VARCHAR(30) NULL,
    total DECIMAL(12,2) NULL,
    INDEX idx_idempotencia_vence (vence_en)
) ENGINE=InnoDB;
