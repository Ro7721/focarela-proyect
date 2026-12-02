# Focarela Frontend

Panel de operación y catálogo web para el backend Spring Boot de Focarela.

## Desarrollo

1. Inicia MySQL y ejecuta el esquema raíz `data-base.sql` si la base todavía no existe. Ese archivo ya crea `comprobante_pago`.
2. Configura el backend con `FOCARELA_JWT_SECRET` (secreto aleatorio de al menos 32 bytes), `DB_URL`, `DB_USERNAME`, `DB_PASSWORD` y `FOCARELA_ALLOWED_ORIGINS` (lista de orígenes separada por comas; no uses `*`).
3. Asegúrate de que exista un usuario activo con rol `ADMIN` o `ADMINISTRADOR`. El alta y administración de usuarios requieren un administrador autenticado.
4. Copia `.env.example` a `.env.local` y ajusta `REACT_APP_API_URL` si el backend no usa `http://localhost:8080`.
5. Ejecuta `npm install` y `npm start`.

La especificación de endpoints y esquemas está en `../backfocarela/src/main/resources/static/openapi.yaml`. Los servicios de `src/api` usan esa API; `src/api/axiosClient.js` añade el JWT, serializa parámetros y normaliza errores HTTP.

## Autenticación y permisos

El inicio de sesión usa `POST /usuario/login`. El navegador conserva el JWT solo en `sessionStorage` y lo elimina al vencer o recibir un 401. El backend aplica la autorización por rol en cada solicitud; la navegación del frontend solo refleja esos mismos permisos.

El backend protege productos, categorías, clientes y pedidos con JWT, por lo que el catálogo web también requiere una cuenta autorizada para consultar y registrar pedidos. La API actual no incluye endpoints públicos de catálogo ni de pedidos.

## Scripts

- `npm start`: servidor local de desarrollo.
- `npm run build`: compilación de producción.
- `npm test`: pruebas de Create React App.

Los comprobantes internos se consultan y descargan mediante los endpoints `/comprobante`. La integración actual no transmite comprobantes a SUNAT.
