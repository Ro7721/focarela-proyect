# Reversión de la migración 002

Desactivar primero el endpoint público y detener las solicitudes en curso.
Eliminar la tabla de idempotencia invalida las claves almacenadas: un reintento
posterior podría crear un pedido duplicado. Conservar un respaldo y confirmar
que no habrá reintentos antes de ejecutar:

```sql
DROP TABLE idempotencia_pedido_publico;
```

Volver también a una versión del backend que no requiera `Idempotency-Key` ni
consulte esa tabla. Los pedidos existentes no se eliminan.
