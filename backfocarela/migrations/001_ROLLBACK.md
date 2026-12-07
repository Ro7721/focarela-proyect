# Reversión de la migración 001

Antes de revertir, realizar otro respaldo y detener las escrituras. Ejecutar:

```sql
SELECT COUNT(*) FROM Pedido WHERE idUsuario IS NULL;
```

Si el resultado no es cero, **no** se puede restaurar `NOT NULL` sin decidir
qué hacer con cada pedido anónimo. No se deben borrar ni atribuir esos pedidos
a un usuario sin una decisión expresa del negocio. Cuando no haya filas nulas:

```sql
ALTER TABLE Pedido MODIFY COLUMN idUsuario CHAR(36) NOT NULL;
```

El respaldo previo a esta ejecución se guardó en
`C:\Users\jennifer\AppData\Local\Temp\opencode\focarela-respaldo-20261205.sql`.
Contiene datos de la base y debe protegerse y conservarse fuera del repositorio.
