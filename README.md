# Focarela

Panel de operación (React) y catálogo web para el backend Spring Boot de Focarela.

## Desarrollo

1. Inicia MySQL y ejecuta `data-base.sql` desde la raíz del repositorio si la base todavía no existe. Ese archivo crea las tablas, columnas e índices que usan las entidades JPA.
2. Aplica una vez `backfocarela/migrations/002_idempotencia_pedidos.sql` sobre la misma base. En MySQL Workbench, selecciona la base configurada en el backend, abre el archivo y ejecútalo. Desde CMD en la raíz, también puedes correr `mysql -h localhost -u USUARIO -p BASE_DATOS < backfocarela/migrations/002_idempotencia_pedidos.sql`; MySQL solicitará la contraseña. El `CREATE TABLE IF NOT EXISTS` permite reejecutarlo si la tabla ya existe.
3. Configura el backend con `FOCARELA_JWT_SECRET` (secreto aleatorio de al menos 32 bytes), `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` y `FOCARELA_ALLOWED_ORIGINS` (lista de orígenes separada por comas; no uses `*`).
4. Asegúrate de que exista un usuario activo con rol `ADMIN` o `ADMINISTRADOR`. El alta y administración de usuarios requieren un administrador autenticado.
5. Desde `front-jose`, copia `.env.example` a `.env.local` y ajusta `REACT_APP_API_URL` si el backend no usa `http://localhost:8080`.
6. Desde `front-jose`, ejecuta `npm install` y `npm start`.

La especificación de endpoints y esquemas está en `backfocarela/src/main/resources/static/openapi.yaml`. Los servicios de `front-jose/src/api` usan esa API; `createResource.js` concentra el CRUD estándar y `api.js` añade el JWT, serializa parámetros y normaliza errores HTTP.

### Catálogo de productos

La tienda y las vistas públicas deben consultar `GET /producto/listar`, `GET /producto/buscar?nombre=...`, `GET /producto/categoria/{idCategoria}` y `GET /producto/buscar/{idProducto}`; todas estas rutas devuelven únicamente productos activos. El panel administrativo debe usar `GET /producto/admin/listar` con JWT de rol `ADMIN` para ver tanto productos activos como inactivos.

## Rutas

La aplicación usa enrutamiento por hash para funcionar también cuando el build se sirve como archivo estático:

- `#/` — catálogo público.
- `#/admin/login` — inicio de sesión del personal.
- `#/admin/dashboard`, `#/admin/pedidos`, `#/admin/caja`, etc. — módulos del panel.

`front-jose/src/config/navigation.js` es la fuente única de roles, menú, rutas y permisos. Para agregar una página se registra allí y en el mapa `PAGINAS` de `front-jose/src/App.js`.

## Autenticación y permisos

El inicio de sesión usa `POST /usuario/login`. El JWT vence en 15 minutos (900000 ms por defecto; se configura con `FOCARELA_JWT_EXPIRATION_MS`). El navegador lo conserva en `localStorage` y lo elimina al vencer o recibir un 401; la sesión se sincroniza entre pestañas. El backend aplica la autorización por rol en cada solicitud y la navegación del frontend solo refleja esos mismos permisos.

El stream SSE de pedidos del personal es `GET /api/staff/pedidos/stream?token=JWT` y admite ADMIN, CAJERO y COCINA. El token en la URL es una limitación aceptada solo para uso local, porque las URL pueden guardarse en logs e historial. El cliente público de la tienda no debe conectarse a este stream.

El catálogo público devuelve únicamente productos activos. El backend también admite pedidos anónimos mediante `POST /api/publico/pedidos`, con `Idempotency-Key`; el contrato está en `CONTRATO_PEDIDO_PUBLICO.md`. El checkout actual del frontend todavía usa el flujo del panel y muestra el requisito de iniciar sesión con un rol autorizado; aún falta conectarlo al endpoint público. El carrito se conserva en `sessionStorage` para que el personal pueda iniciar sesión y continuar.

### Caja: estado pendiente de reconciliación

Se detectó una discrepancia en la interpretación de `caja.estado`: el frontend toma `true` como caja cerrada y el cierre del backend guarda `false`. La apertura/cierre se conserva sin cambios en esta implementación. Revisar y unificar esa convención en un trabajo posterior; el total de ingresos sigue derivándose de las ventas pagadas.

## Scripts

- Desde `front-jose`, `npm start`: servidor local de desarrollo.
- Desde `front-jose`, `npm run build`: compilación de producción.
- Desde `front-jose`, `npm test`: pruebas de Create React App.

Los comprobantes internos se consultan y descargan mediante los endpoints `/comprobante`. La integración actual no transmite comprobantes a SUNAT.
