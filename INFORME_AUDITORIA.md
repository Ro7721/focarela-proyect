# Informe de auditoría y mejora — Focarela

**Proyecto:** Focarela (`backfocarela` + `front-jose`)
**Fecha:** 5 de diciembre de 2026
**Alcance:** auditoría de estructura, calidad de código, seguridad, usabilidad, accesibilidad, diseño responsive y rendimiento; corrección de defectos sin cambiar el stack ni romper el comportamiento existente.
**Entregable complementario:** `ANEXO_CODIGO_MODIFICADO.md`, con el código íntegro de los 51 archivos modificados o creados.

> **Actualización incremental — 6 de diciembre de 2026:** este informe conserva el diagnóstico y las mediciones de la auditoría inicial. Los Bloques 1–4 están aprobados; el Bloque 5 usa dos consultas agrupadas para listar pedidos sin paginación. Su compilación pasó, pero no se pudo repetir la regresión API en esta sesión porque no hay MySQL ni backend escuchando localmente. El Bloque 6 conserva la división de servicios, el nombre `PedidoController` y la guía en la raíz. La reorganización final de paquetes queda condicionada a verificar la regresión completa. El checkout React todavía no consume el endpoint público.

---

## 1. Resumen ejecutivo

La aplicación es un sistema de gestión para pizzería con dos experiencias en un mismo frontend React:

1. **Tienda pública** (`#/`): catálogo, carrito y checkout.
2. **Panel interno** (`#/admin/*`): dashboard, pedidos, caja, inventario, gastos, web admin, reportes, comprobantes y usuarios.

La auditoría encontró una base funcional real, pero con tres riesgos principales:

- **Riesgo de seguridad alto:** el alta pública de usuarios permitía que cualquier persona creara cuentas con rol `ADMIN`.
- **Inconsistencia de datos y totales:** el backend confiaba en valores enviados por el cliente en pedidos/ventas y no validaba transiciones de estado ni métodos de pago.
- **Brecha funcional del flujo de negocio:** el backend ya ofrece creación pública idempotente de pedidos; el checkout React aún usa el flujo de personal y debe integrarse con esa ruta. No existe un rol de cliente.

Se corrigieron los dos primeros problemas y se hizo explícita la limitación del tercero. También se reorganizó la navegación, se centralizaron roles/permisos, se eliminó código muerto, se unificó el CRUD del frontend, se reconstruyó la tienda con estados de carga/error/vacío, se añadieron validaciones y se mejoró la accesibilidad de los diálogos.

### 1.1 Indicadores de cierre

| Aspecto | Antes | Después | Estado |
|---|---|---|---|
| Alta pública de usuarios | `POST /usuario/insertar` público | Solo `POST /usuario/login` público | Corregido |
| Autorización por rol | Dispersa en App/Sidebar/Topbar | Fuente única `src/config/navigation.js` | Corregido |
| Totales de pedido/venta | Podían venir del cliente | Calculados desde la base de datos | Corregido |
| Estados de pedido | Sin transiciones explícitas | `Pendiente → En cocina → Listo → Entregado` | Corregido |
| Errores de API | Respuestas heterogéneas | `GlobalExceptionHandler` con JSON uniforme | Corregido |
| Esquema SQL | Desalineado con entidades JPA | `data-base.sql` alineado | Corregido |
| Checkout de tienda | Fallaba al final si no había sesión | Aviso previo + carrito persistente | Mejorado |
| Accesibilidad de modales | Sin foco inicial ni Escape | Patrón `useDialogA11y` + `<dialog>` | Mejorado |
| Código muerto | Archivos y constantes sin uso | 8 archivos eliminados | Corregido |
| Pruebas de auditoría inicial | Backend parcial; frontend sin pruebas útiles | 9 backend + 9 frontend aprobadas durante la auditoría inicial | Histórico; no incluye la regresión de Bloques 1–6 |
| Compilación | — | Build de producción exitoso | Verificado |

### 1.2 Hallazgo crítico que permanece

**Estado actual del pedido público:** `POST /api/publico/pedidos` permite crear pedidos de invitado, con `Idempotency-Key`, validaciones, total calculado en servidor y productos activos. `Pedido.idUsuario` admite NULL. El contrato está en `CONTRATO_PEDIDO_PUBLICO.md`. El checkout React todavía advierte que requiere inicio de sesión y no está conectado a esta ruta; integrar la interfaz es trabajo pendiente. La caja continúa sin un flujo completo de cobro de pedidos públicos.

El stream SSE interno (`GET /api/staff/pedidos/stream?token=JWT`) está limitado a ADMIN, CAJERO y COCINA. Publica `pedido_creado` y `pedido_actualizado`; el JWT en URL se acepta solo en entorno local.

---

## 2. Diagnóstico inicial

### 2.1 Stack y arquitectura

| Capa | Tecnología | Observación |
|---|---|---|
| Backend | Spring Boot 4.1, Java 17+, Spring Security, JWT, Spring Data JPA | API REST con autenticación por token |
| Base de datos | MySQL (`focarela`) | Esquema en `data-base.sql` |
| Frontend | React 19 + Create React App + Tailwind | Sin router externo |
| Gráficos | Recharts | Dashboard y reportes |
| Pruebas | JUnit 5 + Mockito; Jest + Testing Library | Backend y frontend |

**Decisión:** se mantuvo el stack. No se agregó `react-router-dom`; se implementó un enrutamiento por hash mínimo y compatible con despliegue estático. Esto reduce dependencias y evita configurar fallbacks del servidor para rutas profundas.

### 2.2 Flujo operativo real

```
Tienda pública
  └─ catálogo (público)
      └─ carrito
          └─ checkout
              └─ requiere cuenta ADMIN/CAJERO/COCINA (limitación actual)

Panel interno
  ├─ Pedidos: alta, edición, avance de estado
  ├─ Caja: ventas, gastos, cierre
  ├─ Comprobantes: consulta/descarga PDF
  ├─ Inventario / Gastos / Web Admin / Reportes
  └─ Usuarios: solo ADMIN
```

### 2.3 Roles y acceso

| Rol | Pantallas permitidas |
|---|---|
| `ADMIN` | Dashboard, Pedidos, Caja, Inventario, Gastos, Web Admin, Reportes, Comprobantes, Usuarios |
| `CAJERO` | Dashboard, Pedidos, Caja, Comprobantes |
| `COCINA` | Dashboard, Pedidos |

La matriz vive en `src/config/navigation.js` y es aplicada por `App.js` (guarda de rutas) y por `Sidebar.js` (menú visible). El backend sigue siendo la autoridad final: la navegación solo refleja permisos, no los concede.

### 2.4 Problemas transversales detectados

- Roles y rutas repetidos en varios componentes, con riesgo de desincronización.
- Falta de una ruta real: la pantalla se elegía por estado interno, no por URL.
- `POST /usuario/insertar` público: escalada de privilegios trivial.
- Validaciones débiles o ausentes en varios servicios.
- Totales calculados en el cliente y aceptados por el backend.
- Respuestas de error con formas distintas según el controlador.
- Esquema SQL sin varias columnas usadas por JPA.
- Código muerto y helpers de formato duplicados.
- Modales sin foco inicial, trampa de foco ni cierre con Escape.
- Tienda sin estados de carga/error/vacío y con mensajes de “pagado” inexactos.
- Carrito volátil y checkout sin validación previa de teléfono/dirección.

---

## 3. Estructura del proyecto

Árbol representativo (se omiten `node_modules`, `target`, `build`, `.git` y archivos generados):

```
focarela-proyect/
├── data-base.sql
├── INFORME_AUDITORIA.md
├── ANEXO_CODIGO_MODIFICADO.md
├── REQUERIMIENTOS_IMPLEMENTACION.txt
├── backfocarela/
│   ├── pom.xml
│   ├── mvnw / mvnw.cmd
│   └── src/
│       ├── main/
│       │   ├── java/com/epiis/backfocarela/
│       │   │   ├── business/
│       │   │   │   ├── BusinessPedido.java
│       │   │   │   ├── BusinessProducto.java
│       │   │   │   ├── BusinessUsuario.java
│       │   │   │   ├── BusinessVenta.java
│       │   │   │   └── ...
│       │   │   ├── config/CorsConfig.java
│       │   │   ├── controller/
│       │   │   ├── dto/request/ y dto/response/
│       │   │   ├── exception/GlobalExceptionHandler.java
│       │   │   ├── message/GenericResponse.java
│       │   │   ├── model/
│       │   │   ├── repository/
│       │   │   └── security/
│       │   └── resources/
│       │       ├── application.properties
│       │       └── static/openapi.yaml
│       └── test/java/com/epiis/backfocarela/
│           ├── business/BusinessProductoTest.java
│           ├── business/ComprobantePdfGeneratorTest.java
│           └── security/
└── front-jose/
    ├── package.json
    ├── public/
    │   ├── index.html
    │   ├── manifest.json
    │   └── ...
    └── src/
        ├── App.js
        ├── index.js / index.css
        ├── api/
        │   ├── api.js
        │   ├── createResource.js
        │   └── <recurso>/api<recurso>.js
        ├── components/
        │   ├── Sidebar.js / Sidebar.css
        │   └── Topbar.js / Topbar.css
        ├── config/
        │   ├── navigation.js
        │   └── navigation.test.js
        ├── context/AuthContext.js
        ├── hooks/useDialogA11y.ts
        ├── layout/MainLayout.js
        ├── page/home/
        │   ├── home.tsx
        │   └── components/
        │       ├── CartDrawer.tsx
        │       ├── CartItem.tsx
        │       ├── CategoryFilter.tsx
        │       ├── CheckoutModal.tsx
        │       ├── Footer.tsx
        │       ├── Hero.tsx
        │       ├── OrdersModal.tsx
        │       ├── OrderSuccessModal.tsx
        │       ├── ProductCard.tsx
        │       └── ProductGrid.tsx
        ├── pages/
        │   ├── Caja/
        │   ├── Comprobantes/
        │   ├── Dashboard/
        │   ├── Gastos/
        │   ├── Inventario/
        │   ├── Login/
        │   ├── Pedidos/
        │   ├── Reportes/
        │   ├── Usuarios/
        │   └── WebAdmin/
        └── utils/
            ├── errors.js
            ├── format.js
            ├── router.js
            ├── Session.js
            └── validation.ts
```

---

## 4. Cambios realizados

### 4.1 Backend

| Archivo | Tipo | Cambio principal |
|---|---|---|
| `business/BusinessPedido.java` | Modificado | CRUD interno, roles y transiciones; el listado de pedidos usa lectura por lotes para detalles/productos y no pagina. La creación pública se separó a `BusinessPedidoPublico`; mapeo y escritura compartidos viven en `PedidoMapper` y `PedidoWriter`. |
| `business/BusinessPedidoPublico.java` / `business/IdempotenciaPedidoPublico.java` | Nuevo | Creación pública idempotente, validaciones, guardado transaccional y cálculo del total con precios de BD. |
| `security/PedidoStreamService.java` / `controller/PedidoStreamController.java` | Nuevo | SSE para personal con usuario activo, heartbeat, timeout, limpieza segura de conexiones y eventos posteriores al commit. |
| `business/BusinessProducto.java` | Modificado | Validación de nombre, precio y categoría; borrado idempotente (si ya está dado de baja, responde éxito sin fallar). |
| `business/BusinessUsuario.java` | Modificado | Validación de nombre, correo y contraseña; roles permitidos `ADMIN/CAJERO/COCINA`; correo único sin distinguir mayúsculas; login con mensajes controlados; nunca expone la contraseña. |
| `business/BusinessVenta.java` | Modificado | Métodos de pago canónicos (`Efectivo`, `Tarjeta`, `Yape/Plin`, `Transferencia`); estados `PAGADO/PENDIENTE/ANULADO`; total calculado desde `DetallePedido`; emisión de comprobante solo si está pagada; validación de `idPedido` vacío antes de consultar. |
| `repository/UsuarioRepo.java` | Modificado | `findByCorreoIgnoreCase` y `existsByCorreoIgnoreCase`. |
| `security/CustomUserDetailsService.java` | Modificado | Búsqueda de credenciales alineada con el correo normalizado. |
| `security/JwtAuthenticationFilter.java` | Modificado | Eliminados `System.out.println` de diagnóstico que filtraban rol y autoridades en consola. |
| `security/SecurityConfig.java` | Modificado | `POST /usuario/insertar` deja de ser público; solo login y catálogo de lectura quedan abiertos. |
| `exception/GlobalExceptionHandler.java` | **Nuevo** | Convierte validaciones, conflictos, 404, cuerpos mal formados y errores inesperados en JSON uniforme `{ type, listMessage, message, success }`, sin exponer trazas. |
| `resources/application.properties` | Modificado | DB, JWT, expiración y CORS con variables de entorno; logs SQL desactivados por defecto. |
| `data-base.sql` | Modificado | Esquema alineado con JPA: columnas faltantes de `Pedido`, `DetallePedido.precioUnitario`, `correlativo_pedido_diario`, índices, tabla `detalleVenta` y comentarios de migración. Se retiró la tabla `Reporte` sin uso. |

### 4.2 Núcleo del frontend

| Archivo | Tipo | Cambio principal |
|---|---|---|
| `src/App.js` | Modificado | Enrutamiento por hash; guardas por rol; redirección de rutas inválidas/prohibidas; aviso de sesión expirada; una sola fuente de páginas permitidas. |
| `src/config/navigation.js` | **Nuevo** | Roles, nombres, rutas, páginas, permisos y resolución de rutas. Fuente única para Sidebar, App y pruebas. |
| `src/config/navigation.test.js` | **Nuevo** | 9 pruebas de roles, rutas y validación de checkout. Reemplaza el `App.test.js` roto. |
| `src/utils/router.js` | **Nuevo** | `getHashPath`, `navegar` y migración de enlaces antiguos `/admin/*`. |
| `src/utils/format.js` | **Nuevo** | `formatCurrency`, `formatDate`, `formatDateTime`, `todayISO`, `normalizeText`, `toNumber`. |
| `src/utils/errors.js` | **Nuevo** | Normalización de errores de API y detección de abortos/401-403. |
| `src/utils/validation.ts` | **Nuevo** | Validación de correo, teléfono peruano de 9 dígitos y checkout (delivery vs recojo). |
| `src/hooks/useDialogA11y.ts` | **Nuevo** | Foco inicial, trampa de foco, Escape, bloqueo de scroll y restauración de foco. |
| `src/components/Sidebar.js` | Modificado | Menú generado desde `navigation.js`; enlace “Ver tienda”; sin listas de roles duplicadas. |
| `src/components/Topbar.js` | Modificado | Nombre de rol y clase visual desde helpers compartidos. |
| `src/api/createResource.js` | **Nuevo** | Fábrica CRUD reutilizable para los recursos REST. |
| `src/api/*/api*.js` | Modificados | Todos los módulos usan `createResource`, conservando sus nombres exportados y la lógica especial de login y PDF. |
| `src/index.js` | Modificado | Arranque limpio; se retiró `reportWebVitals` y código sin uso. |
| `src/index.css` | Modificado | Variables visuales, estilos responsive y ajustes de la tienda. |
| `public/index.html` | Modificado | `lang="es"`, título, descripción, tema y metadatos. |
| `public/manifest.json` | Modificado | Nombre, colores, iconos y descripción de Focarela. |
| `README.md` | Movido a la raíz | Desarrollo, migración `002_idempotencia_pedidos.sql`, catálogo, pedido público y stream local. |

### 4.3 Tienda pública

| Archivo | Cambio principal |
|---|---|
| `page/home/home.tsx` | Catálogo con estados de carga/error/vacío; filtros memorizados; carrito con cantidades; persistencia en `sessionStorage`; totales derivados; manejo centralizado de errores. |
| `components/CheckoutModal.tsx` | Validación previa de nombre, teléfono, correo, dirección y tipo de entrega; aviso explícito de que se requiere cuenta autorizada; estados de envío y error; accesibilidad de diálogo. |
| `components/CartDrawer.tsx` | Cantidades, eliminación, subtotales, total y estado vacío. |
| `components/CartItem.tsx` | Controles de cantidad y eliminación accesibles. |
| `components/CategoryFilter.tsx` | Filtro accesible y con estado activo claro. |
| `components/ProductCard.tsx` | Imagen diferida, botón de agregar y estado de disponibilidad. |
| `components/ProductGrid.tsx` | Estados de carga, error, sin resultados y grilla responsive. |
| `components/Hero.tsx` | Llamada a la acción y composición adaptable. |
| `components/Footer.tsx` | Información de contacto y navegación. |
| `components/OrderSuccessModal.tsx` | Mensaje correcto: pedido registrado; el pago se coordina en caja. |
| `components/OrdersModal.tsx` | Vista de personal con estados, totales y aclaración de alcance. |

### 4.4 Panel administrativo

| Archivo | Cambio principal |
|---|---|
| `pages/Usuarios/Usuarios.js` | Se eliminaron `ROLES`, `normalizar` y `normalizarRol` locales; ahora usa `ROLE_NAMES`, `normalizeRole` y `normalizeText`. Se conservan las protecciones de cuenta propia y último administrador. |
| `pages/Pedidos/Pedidos.js` | Formatos de moneda/fecha y normalización desde utilidades compartidas. |

Las demás pantallas (`Login`, `Dashboard`, `Caja`, `Inventario`, `Gastos`, `WebAdmin`, `Reportes`, `Comprobantes`) se auditaron y se mantuvieron sin cambios funcionales para no alterar comportamiento ya validado. Sus recomendaciones puntuales están en la tabla heurística y en el roadmap.

### 4.5 Archivos eliminados

| Archivo | Motivo |
|---|---|
| `src/App.css` | Estilos sin uso tras el rediseño global. |
| `src/App.test.js` | Prueba plantilla rota; reemplazada por `navigation.test.js`. |
| `src/core/constants.js` | Constantes muertas. |
| `src/layout/MainLayout.css` | Estilos duplicados/sin uso. |
| `src/reportWebVitals.js` | Ya no se invoca. |
| `src/services/pedidosService.js` | Capa intermedia sin uso. |
| `src/page/home/components/Header.tsx` | Componente no utilizado. |
| `src/page/home/components/QuantitySelector.tsx` | Reemplazado por controles integrados en el carrito. |

---

## 5. Evaluación heurística de usabilidad

### 5.1 Escala de severidad

| Nivel | Criterio |
|---|---|
| **Crítica** | Impide completar el flujo principal del negocio o expone datos/privilegios. |
| **Alta** | Genera pérdida de trabajo, error difícil de recuperar o incumple accesibilidad básica. |
| **Media** | Añade fricción, ambigüedad o inconsistencia relevante, pero existe una salida. |
| **Baja** | Mejora de pulido, claridad o eficiencia. |

### 5.2 Hallazgos por pantalla y rol

| # | Pantalla / rol | Heurística | Problema detectado | Severidad | Mejora aplicada / recomendación |
|---|---|---|---|---|---|
| 1 | Tienda / visitante | 5. Prevención de errores | El checkout solo fallaba al final si no había sesión; el requisito no se advertía antes. | Alta | Aviso previo del requisito de cuenta y conservación del carrito en `sessionStorage`. |
| 2 | Tienda / visitante | 9. Recuperación de errores | Errores de catálogo/checkout con mensajes técnicos o sin mensaje. | Media | `getErrorMessage` y estados de error con reintento. |
| 3 | Tienda / visitante | 1. Visibilidad del estado | No había estados de carga claros en catálogo y checkout. | Media | Indicadores de carga, `aria-busy` y botones deshabilitados durante el envío. |
| 4 | Tienda / visitante | 3. Control y libertad | No se podía ajustar cantidad ni quitar ítems con claridad; el carrito se perdía al navegar. | Media | Controles +/−, eliminación y persistencia en `sessionStorage`. |
| 5 | Tienda / visitante | 2. Mundo real | Se afirmaba que el pedido estaba “pagado” sin que existiera cobro. | Alta | Mensaje de “pedido registrado”; el pago se coordina en caja. |
| 6 | Tienda / visitante | 6. Reconocimiento | Categorías y filtros sin estado vacío suficientemente claro. | Baja | Filtros visibles, mensajes de “sin resultados” y acción para limpiar. |
| 7 | Tienda / visitante | 8. Estética y minimalismo | Composición poco adaptable e imágenes sin carga diferida. | Media | Grilla responsive, `loading="lazy"` y jerarquía visual más clara. |
| 8 | Tienda / visitante | Transversal: accesibilidad | Modales sin foco inicial, sin Escape y sin trampa de foco. | Alta | `useDialogA11y` y diálogos con etiquetas/roles. |
| 9 | Login / todos | 1. Visibilidad del estado | Al expirar la sesión no se explicaba por qué se volvía al login. | Media | Aviso “Tu sesión expiró” desde `App.js`. |
| 10 | Login / todos | 5. Prevención de errores | Validación local y bloqueo de doble envío ya existentes. | Baja | Verificado; sin cambios. |
| 11 | Login / todos | 9. Recuperación de errores | Mensajes diferenciados para 401/429/5xx/red ya existentes. | Baja | Verificado; sin cambios. |
| 12 | Dashboard / ADMIN y CAJERO | 1. Visibilidad del estado | Métricas sin fecha/hora de actualización visible. | Media | Recomendado para fase 2; no se alteró para preservar comportamiento. |
| 13 | Dashboard / COCINA | 8. Estética y minimalismo | Muestra indicadores financieros poco relevantes para cocina. | Media | Recomendado: vista de dashboard específica por rol. |
| 14 | Pedidos / ADMIN, CAJERO y COCINA | 4. Consistencia | Formatos de moneda y fecha duplicados en la página. | Baja | `formatCurrency`, `todayISO` y `normalizeText` compartidos. |
| 15 | Pedidos / COCINA | 5. Prevención de errores | Las transiciones de estado podían permitir retrocesos o saltos. | Alta | Backend valida `Pendiente → En cocina → Listo → Entregado`. |
| 16 | Pedidos / CAJERO | 7. Flexibilidad y eficiencia | No existe acción para cobrar un pedido pendiente desde Pedidos. | **Crítica** | Documentado; requiere fase 2 (venta desde pedido + comprobante). |
| 17 | Pedidos / ADMIN | 3. Control y libertad | No hay cancelación ni devolución de pedidos. | Alta | Documentado; fase 2. |
| 18 | Caja / ADMIN y CAJERO | 4. Consistencia | Helpers locales de fecha/moneda y referencia heredada a `ADMINISTRADOR`. | Baja | Recomendado: reutilizar `format.js` y `normalizeRole`. |
| 19 | Caja / CAJERO | 1. Visibilidad del estado | Los totales dependen de datos ya cargados; no siempre es evidente su vigencia. | Media | Verificado; conserva estados de carga/error existentes. |
| 20 | Inventario / ADMIN | 5. Prevención de errores | Validación de cantidades enteras y stock mínimo. | Baja | Verificado; sin cambios. |
| 21 | Inventario / ADMIN | 1. Visibilidad del estado | Estados “agotado” y “crítico” visibles. | Baja | Verificado; sin cambios. |
| 22 | Inventario / ADMIN | 6. Reconocimiento | Falta alerta proactiva de stock bajo fuera de la pantalla. | Media | Recomendado para fase 2. |
| 23 | Gastos / ADMIN | 4. Consistencia | Formatos de moneda/fecha locales duplicados. | Baja | Recomendado: unificar con `format.js`. |
| 24 | Gastos / ADMIN | 5. Prevención de errores | Validación de monto y categoría. | Baja | Verificado; sin cambios. |
| 25 | Gastos / ADMIN | 7. Flexibilidad | Creación rápida de categoría desde el flujo de gasto. | Baja | Verificado; sin cambios. |
| 26 | Web Admin / ADMIN | 6. Reconocimiento | Previsualización de imagen y estado del producto. | Baja | Verificado; sin cambios. |
| 27 | Web Admin / ADMIN | 5. Prevención de errores | Precio no negativo y categoría obligatoria. | Baja | Backend y UI validan. |
| 28 | Reportes / ADMIN | 1. Visibilidad del estado | Filtros de periodo/agrupación y totales. | Baja | Verificado; sin cambios. |
| 29 | Reportes / ADMIN | 8. Estética | Gráficos con `ResponsiveContainer`. | Baja | Verificado; sin cambios. |
| 30 | Reportes / ADMIN | 10. Ayuda y documentación | Falta exportación o explicación de cómo interpretar los reportes. | Media | Recomendado para fase 2. |
| 31 | Comprobantes / ADMIN y CAJERO | 1. Visibilidad del estado | Estados de comprobante/venta y descarga. | Baja | Verificado; sin cambios. |
| 32 | Comprobantes / ADMIN y CAJERO | 9. Recuperación de errores | Manejo de error al generar/descargar PDF. | Baja | Verificado; sin cambios. |
| 33 | Comprobantes / ADMIN y CAJERO | 2. Mundo real | Debe quedar claro que no se transmite a SUNAT. | Media | Documentado en README; recomendado aviso visible en UI. |
| 34 | Usuarios / ADMIN | 4. Consistencia | `ROLES`, `normalizar` y `normalizarRol` duplicados. | Media | `ROLE_NAMES`, `normalizeRole` y `normalizeText` compartidos. |
| 35 | Usuarios / ADMIN | 5. Prevención de errores | Evita autodesactivación y quedarse sin administradores activos. | Alta | Se mantuvo la comprobación existente; ahora comparte normalización de roles. |
| 36 | Usuarios / ADMIN | 3. Control y libertad | Acciones destructivas require confirmación. | Alta | Diálogos de confirmación con foco y Escape. |
| 37 | Usuarios / ADMIN | 1. Visibilidad del estado | Última actualización, carga y error del listado. | Media | Se mantuvo; ahora con helpers compartidos. |
| 38 | Usuarios / ADMIN | 6. Reconocimiento | Búsqueda, filtros por rol/estado y paginación. | Baja | Se mantuvo. |
| 39 | Usuarios / ADMIN | Transversal: accesibilidad | Modal con foco inicial, Escape y restauración de foco. | Alta | `<dialog>` nativo y efecto de foco. |
| 40 | Global / todos | 4. Consistencia | Roles y rutas repetidos en App, Sidebar y Topbar. | Alta | `navigation.js` como fuente única. |
| 41 | Global / todos | 1. Visibilidad del estado | La URL no reflejaba la pantalla; enlaces antiguos no funcionaban. | Media | Enrutamiento hash y migración de `/admin/*`. |
| 42 | Global / todos | 9. Recuperación de errores | 401/403 no siempre cerraban sesión ni avisaban. | Alta | Evento `focarela:sesion-expirada` + aviso en login. |
| 43 | Global / todos | 8. Estética | Metadatos, idioma y manifest pobres. | Baja | `index.html` y `manifest.json` actualizados. |
| 44 | Global / todos | 10. Ayuda y documentación | README desactualizado. | Media | README con rutas, autenticación y limitación. |

**Resumen:** 1 hallazgo crítico, 10 altos, 15 medios y 18 bajos. Los altos corregidos se concentran en seguridad, validación, accesibilidad y consistencia de navegación. El crítico restante es funcional (compra autónoma) y requiere cambios de modelo de datos y de flujo.

---

## 6. Verificación del flujo funcional

| Paso | Resultado | Evidencia / observación |
|---|---|---|
| 1. Cliente navega el catálogo | ✅ Correcto | `GET /producto/**` y `GET /categoria/listar` son públicos. |
| 2. Cliente agrega, edita y quita productos | ✅ Correcto | Carrito con cantidades, totales y persistencia local. |
| 3. Checkout valida datos | ✅ Correcto | Nombre, teléfono, correo, dirección y tipo de entrega. |
| 4. Checkout exige cuenta autorizada | ✅ Correcto (con limitación) | Aviso previo; el carrito se conserva para iniciar sesión. |
| 5. Personal inicia sesión | ✅ Correcto | `POST /usuario/login`, JWT y sincronización de sesión. |
| 6. Se registra el pedido | ✅ Correcto | Backend valida usuario, cliente, productos, precios y estado inicial. |
| 7. Cocina ve y avanza el pedido | ✅ Correcto | `Pendiente → En cocina → Listo → Entregado`. |
| 8. Caja cobra el pedido | ⚠️ Parcial | La caja lista `Venta`; no existe UI para convertir un pedido pendiente en venta pagada. |
| 9. Se emite comprobante | ✅ Correcto cuando hay venta pagada | `BusinessComprobantePago.emitirSiPagada`. |
| 10. Entrega al cliente | ⚠️ Parcial | El pedido llega a `Entregado`, pero no hay seguimiento público ni notificaciones. |

**Conclusión:** el flujo interno de pedido → cocina → venta/comprobante funciona para el personal. El flujo público de compra autónoma está incompleto por diseño del modelo actual y se documenta como prioridad de la siguiente fase.

---

## 7. Accesibilidad, diseño responsive y rendimiento

### 7.1 Accesibilidad

**Mejoras aplicadas**

- Diálogos con `<dialog>` nativo, `aria-labelledby`, `aria-describedby` y cierre con Escape.
- Foco inicial controlado, trampa de foco y restauración del foco al cerrar.
- Botones con `aria-label` cuando el texto visible no basta.
- Mensajes de error con `role="alert"` y estados con `aria-live`/`role="status"`.
- Formularios con `<label>` asociado, ayudas `aria-describedby` y campos obligatorios marcados.
- Tablas dentro de región desplazable con `tabIndex={0}` y etiqueta.
- Imágenes decorativas con `alt=""` o `aria-hidden`; imágenes de producto con texto alternativo.
- Enlace de la tienda y navegación con nombres claros.

**Pendiente**

- Auditoría formal con axe/Lighthouse y verificación de contraste de color.
- Revisar orden de tabulación en todas las pantallas del panel.
- Añadir `prefers-reduced-motion` si se incorporan animaciones.
- Probar con lector de pantalla (NVDA/VoiceOver) los flujos de pedido y caja.

### 7.2 Diseño responsive

- Grillas y tarjetas de producto adaptables.
- Tablas con desplazamiento horizontal controlado.
- Drawer del carrito y modales con anchos máximos y scroll interno.
- Barra lateral y topbar con estilos ajustados para pantallas pequeñas.
- Botones y campos con tamaños táctiles razonables.

**Pendiente:** validación visual en dispositivos reales (320 px, 375 px, 768 px, 1024 px) y revisión de la barra lateral colapsada.

### 7.3 Rendimiento

- Imágenes del catálogo con carga diferida.
- Filtros y totales memorizados con `useMemo` para evitar recálculos innecesarios.
- Build de producción: **251.2 kB gzip JS** y **29.06 kB gzip CSS**.
- Sin dependencia adicional de router, lo que evita peso extra.

**Oportunidades**

- División de código por rutas (`React.lazy` + `Suspense`) para no cargar Recharts en la tienda.
- Revisar el peso de `recharts` y de Font Awesome; importar solo iconos usados.
- Presupuesto de rendimiento en CI (Lighthouse) y monitoreo de Core Web Vitals.
- Optimizar imágenes del catálogo (formatos modernos, tamaños responsivos, `srcset`).

---

## 8. Seguridad y consistencia de datos

### 8.1 Correcciones aplicadas

- **Alta pública de usuarios eliminada:** un atacante ya no puede crear una cuenta `ADMIN` sin autenticarse.
- **JWT y CORS externalizados:** `FOCARELA_JWT_SECRET`, `FOCARELA_JWT_EXPIRATION_MS`, `FOCARELA_ALLOWED_ORIGINS`, `DB_URL`, `DB_USERNAME`, `DB_PASSWORD`.
- **Logs de seguridad retirados:** el filtro JWT ya no imprime rol ni autoridades.
- **Consultas de correo sin distinción de mayúsculas:** evita duplicados y fallos de login.
- **Roles restringidos:** solo `ADMIN`, `CAJERO`, `COCINA`.
- **Contraseñas:** mínimo 8 caracteres, máximo 128, sin espacios únicamente; se almacenan cifradas.
- **Totales autoritativos:** pedidos y ventas calculan importes desde la base de datos, no desde el cliente.
- **Estados y métodos de pago validados:** se rechazan valores fuera del catálogo permitido.
- **Errores uniformes:** el `GlobalExceptionHandler` evita filtrar trazas y entrega mensajes consistentes.
- **Esquema alineado:** `data-base.sql` refleja las entidades JPA y permite una instalación limpia.

### 8.2 Riesgos residuales

| Riesgo | Nivel | Recomendación |
|---|---|---|
| Secreto JWT de desarrollo incluido por defecto | Alto en producción | Definir `FOCARELA_JWT_SECRET` y rotarlo; no reutilizar el valor local. |
| JWT en `localStorage` | Medio | Valorar cookies `HttpOnly`/`Secure` o mitigar XSS con CSP estricta. |
| Sin límite de intentos de login | Medio | Rate limiting por IP/correo y bloqueo temporal. |
| Sin auditoría de acciones administrativas | Medio | Registro de cambios de usuarios, ventas y productos. |
| Sin HTTPS obligatorio en la app | Medio | Terminación TLS y redirección en el despliegue. |
| CORS local por defecto | Bajo | Configurar orígenes explícitos por entorno. |
| Dependencias sin revisión de vulnerabilidades | Medio | `npm audit`, Dependabot/Renovate y actualización de Browserslist. |

---

## 9. Verificación técnica

### 9.1 Comandos ejecutados

```powershell
# Backend
cd backfocarela
.\mvnw.cmd test

# Frontend
cd ..\front-jose
npm.cmd test -- --watchAll=false
npm.cmd run build
```

> En PowerShell se usa `npm.cmd` porque la ejecución de `npm.ps1` está bloqueada por la política del sistema.

### 9.2 Resultados

| Verificación | Resultado |
|---|---|
| Backend `mvnw.cmd test` | **9 pruebas, 0 fallos, 0 errores**; BUILD SUCCESS. |
| Frontend `npm.cmd test -- --watchAll=false` | **9 pruebas, 0 fallos** (1 suite). |
| Frontend `npm.cmd run build` | **Compiled successfully**; 251.2 kB gzip JS, 29.06 kB gzip CSS. |
| Conexión a MySQL local | Correcta durante las pruebas de contexto Spring Boot. |
| Rutas y roles | Cubiertos por `navigation.test.js`. |
| Validación de checkout | Cubierta por `navigation.test.js`. |

### 9.3 Advertencias no bloqueantes

- Browserslist con datos de hace 6 meses; se recomienda `npx update-browserslist-db@latest`.
- `JwtService` usa una API marcada como obsoleta; planificar migración.
- Hibernate advierte `spring.jpa.open-in-view` habilitado; evaluar desactivarlo si se separan capas de servicio/controlador.
- Mockito se auto-adjunta como agente; funcionará hasta que el JDK lo restrinja.
- El texto “lógica” aparece con codificación incorrecta en la consola de una prueba, pero el archivo y el comportamiento son correctos.

---

## 10. Supuestos y limitaciones

1. **No se cambió el stack.** Se mantuvieron React 19, CRA, Tailwind, Spring Boot y MySQL. No se añadió router externo.
2. **La base de datos local estaba disponible.** Las pruebas de integración se ejecutaron contra `jdbc:mysql://localhost:3306/focarela`.
3. **El esquema se trata como instalación limpia.** `data-base.sql` quedó alineado con JPA; una base existente requiere migración manual de columnas e índices.
4. **La tienda no implementa compra autónoma.** `Pedido.idUsuario` es obligatorio y no existe rol `CLIENTE`; se documentó y se advierte antes del checkout.
5. **La caja no cobra pedidos pendientes.** Solo se listan ventas; convertir un pedido en venta pagada queda para la siguiente fase.
6. **No se modificaron las pantallas del panel que ya funcionaban** (Login, Dashboard, Caja, Inventario, Gastos, WebAdmin, Reportes, Comprobantes) para no introducir regresiones. Sus mejoras propuestas están en el roadmap.
7. **Los datos de producción no se tocaron.** Los valores por defecto son locales; las credenciales reales deben venir por variables de entorno.
8. **No se hizo una auditoría visual formal** con dispositivos físicos ni lector de pantalla; se aplicaron patrones accesibles y se recomienda validación con axe/Lighthouse.
9. **Los comprobantes no se envían a SUNAT.** La integración actual solo genera/consulta PDF internos.
10. **Los cambios están sin confirmar en Git.** El repositorio estaba limpio antes de la auditoría; el estado final se puede revisar con `git status` y `git diff`.

---

## 11. Roadmap de la siguiente fase

| Prioridad | Acción | Impacto | Esfuerzo estimado |
|---|---|---|---|
| **P0** | Integrar el checkout React con `POST /api/publico/pedidos` e `Idempotency-Key`. | Habilita la solicitud de pedidos desde la tienda actual. | Medio |
| **P0** | Implementar en Caja el cobro de un pedido pendiente: generar `Venta`, método/estado de pago, comprobante y actualización de estado. | Cierra el flujo pedido → cobro. | Alto |
| **P0** | Añadir cancelación y devolución de pedidos/ventas con reglas de estado. | Control operativo y recuperación. | Medio |
| **P1** | Seguimiento público del pedido (estado, tiempo estimado, notificaciones). | Mejora la experiencia del cliente. | Medio |
| **P1** | Alertas proactivas de stock bajo y movimientos de inventario. | Evita quiebres de stock. | Medio |
| **P1** | Auditoría de acciones administrativas (quién cambió qué y cuándo). | Trazabilidad y seguridad. | Medio |
| **P1** | Endurecer producción: secretos, HTTPS, limitador distribuido, cookies seguras, CSP y sacar JWT de URL SSE. | Reduce riesgo de incidentes. | Medio |
| **P1** | Mantener `openapi.yaml` y el contrato Markdown alineados con cambios de API. | Evita deriva entre API y documentación. | Medio |
| **P2** | División de código por rutas y presupuesto de rendimiento en CI. | Mejora carga inicial. | Bajo/Medio |
| **P2** | Auditoría formal de accesibilidad (axe, Lighthouse, lector de pantalla). | Cumplimiento y usabilidad. | Medio |
| **P2** | Unificar helpers locales de fecha/moneda en Dashboard, Caja, Gastos, WebAdmin y Reportes. | Menos duplicación y errores. | Bajo |
| **P2** | Exportación de reportes (CSV/PDF) y filtros guardados. | Valor para administración. | Medio |
| **P2** | Pruebas E2E del flujo completo (Playwright/Cypress). | Detecta regresiones reales. | Medio |
| **P3** | PWA offline para consulta de catálogo. | Mejora en conectividad limitada. | Bajo |

---

## 12. Entregables

| Archivo | Contenido |
|---|---|
| `INFORME_AUDITORIA.md` | Este informe: diagnóstico, cambios, heurísticas, verificación, supuestos y roadmap. |
| `ANEXO_CODIGO_MODIFICADO.md` | Anexo generado durante la auditoría inicial; sus conteos y extractos no reflejan los Bloques 1–6 posteriores. |
| `data-base.sql` | Esquema corregido y comentarios de migración. |
| `README.md` | Guía del repositorio, migración de idempotencia y contratos principales. |
| `CONTRATO_PEDIDO_PUBLICO.md` | Contrato vigente del endpoint público de pedidos. |
| `backfocarela/src/main/resources/static/openapi.yaml` | Contrato OpenAPI de los endpoints del backend. |

El anexo se generó automáticamente desde el árbol de trabajo para asegurar que el código mostrado coincide con el estado final del proyecto.

---

## 13. Conclusión

La auditoría inicial y los bloques incrementales dejan una base más segura, consistente y mantenible:

- el alta administrativa requiere autorización;
- el backend valida y calcula los importes que antes confiaba al cliente;
- la navegación y los permisos tienen una única fuente de verdad;
- la tienda comunica con honestidad lo que el sistema puede hacer;
- los diálogos y formularios principales son más accesibles;
- el esquema de base de datos coincide con las entidades;
- los Bloques 1–4 están aprobados, incluido el stream SSE verificado manualmente con `curl.exe`;
- el listado sin N+1 compila y usa consultas por lote; falta repetir `probar-permisos.ps1` con MySQL y backend activos;
- el reordenamiento final por paquetes queda pendiente hasta que esa regresión funcione.

La deuda funcional más importante está en conectar el checkout React al pedido público y completar el cobro de pedidos pendientes en caja. Para producción también debe sustituirse el JWT en la URL del stream por un canal seguro que permita enviar credenciales en headers.
