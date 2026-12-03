-- Normaliza usuarios existentes y evita volver a guardar estado nulo.
UPDATE `focarela`.`usuario`
SET `estado` = 1
WHERE `estado` IS NULL;

ALTER TABLE `focarela`.`usuario`
  MODIFY COLUMN `estado` TINYINT(1) NOT NULL DEFAULT 1;
