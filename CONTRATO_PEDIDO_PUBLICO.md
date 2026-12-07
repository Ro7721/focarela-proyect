# Contrato de pedido público

Estado: implementado y aprobado manualmente en los Bloques 3 y 4. La especificación OpenAPI completa se mantiene en `backfocarela/src/main/resources/static/openapi.yaml`.

## Crear un pedido

`POST /api/publico/pedidos` no requiere JWT. Requiere `Content-Type: application/json` y un encabezado `Idempotency-Key` con un UUID canónico.

```http
POST /api/publico/pedidos
Content-Type: application/json
Idempotency-Key: 63a8c966-d607-4fbf-9e7d-6846a1655f8b
```

```json
{
  "nombre": "María Pérez",
  "telefono": "987654321",
  "tipoEntrega": "DELIVERY",
  "direccion": "Av. Ejemplo 123",
  "detalles": [
    { "idProducto": "identificador-del-producto", "cantidad": 2 }
  ],
  "sitioWeb": ""
}
```

Validaciones:

- `nombre`: obligatorio, hasta 100 caracteres; letras Unicode, marcas diacríticas, espacios, punto, apóstrofo y guion.
- `telefono`: obligatorio; nueve dígitos, comienza con `9`.
- `tipoEntrega`: `DELIVERY` o `RECOJO`.
- `direccion`: obligatoria para `DELIVERY`; hasta 200 caracteres y no admite `<`, `>` ni controles. Para `RECOJO` puede omitirse o estar vacía.
- `detalles`: de 1 a 30 líneas. Cada línea incluye `idProducto` no vacío de hasta 36 caracteres y `cantidad` entre 1 y 50. El producto debe existir y estar activo.
- `sitioWeb`: honeypot, debe estar vacío. Si se llena se responde 400 genérico y no se crea cliente ni pedido.
- Los datos de rol, usuario, precio unitario, subtotal y total no se aceptan como autoridad. El backend obtiene los precios y calcula el total desde la base.

## Respuesta y errores

Éxito: **201 Created** con el mismo pedido para reintentos idempotentes.

```json
{
  "codigo": "uuid-del-pedido",
  "estado": "Pendiente",
  "total": 34.00,
  "numOrden": 20
}
```

Todos los errores JSON usan este formato:

```json
{
  "type": "error",
  "message": "Descripción del error",
  "listMessage": ["Descripción del error"],
  "success": false
}
```

| HTTP | Motivo |
|---|---|
| 400 | Cuerpo o campos inválidos, honeypot lleno o clave UUID inválida. |
| 409 | La clave ya fue usada con datos distintos. |
| 413 | Cuerpo mayor que `PEDIDO_MAX_BODY_BYTES` (16384 por defecto). |
| 429 | Se excedió el límite configurado por IP. |
| 500 | Error interno no previsto. |

El límite por defecto es 20 solicitudes por IP cada 600000 ms. Se basa en la IP del socket, no confía en `X-Forwarded-For` y se mantiene en memoria por instancia. No se agotó el límite durante las pruebas de demo.

## Idempotencia y persistencia

La misma clave y los mismos datos durante la vigencia configurada devuelven `codigo`, `estado`, `total` y `numOrden` originales sin duplicar el pedido. `numOrden` es el correlativo diario ya guardado en el pedido. La misma clave con una huella de datos distinta devuelve 409. La vigencia predeterminada es 86400 segundos (24 horas) y se cambia con `PEDIDO_IDEMPOTENCIA_SEGUNDOS`.

La creación de cliente, pedido, detalles y registro idempotente participa en una transacción. El evento SSE `pedido_creado` se publica después del commit. Los pedidos públicos no tienen usuario asociado (`Pedido.idUsuario` admite NULL).

Antes de arrancar el backend en una base existente, aplica una vez `backfocarela/migrations/002_idempotencia_pedidos.sql` sobre la base configurada. El archivo usa `CREATE TABLE IF NOT EXISTS`. También está incluido en `data-base.sql` para instalaciones nuevas.

El endpoint público solo crea pedidos. Las rutas de consulta, detalle, cambio de estado y borrado bajo `/pedido/**` continúan protegidas por los roles operativos correspondientes.

## Relación con autenticación y SSE

Este POST no necesita JWT. El personal obtiene su JWT con `POST /usuario/login`; el vencimiento predeterminado es 15 minutos (`FOCARELA_JWT_EXPIRATION_MS=900000`) y la respuesta incluye `expiresAt`. El stream del personal y sus eventos están documentados en `backfocarela/src/main/resources/static/openapi.yaml`; la tienda pública no debe conectarse al stream.
