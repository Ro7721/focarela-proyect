-- Ejecutar solo después de realizar y verificar una copia de seguridad.
-- Permite pedidos públicos sin asociarlos falsamente a una cuenta de personal.
ALTER TABLE Pedido MODIFY COLUMN idUsuario CHAR(36) NULL;
