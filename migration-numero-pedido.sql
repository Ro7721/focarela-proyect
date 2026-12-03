-- Ejecutar una sola vez sobre bases focarela ya creadas.
-- MySQL asigna un numero secuencial a los pedidos existentes y genera los nuevos numeros.
ALTER TABLE `focarela`.`pedido`
  ADD COLUMN `numeroPedido` BIGINT UNSIGNED NOT NULL AUTO_INCREMENT UNIQUE AFTER `idPedido`;
