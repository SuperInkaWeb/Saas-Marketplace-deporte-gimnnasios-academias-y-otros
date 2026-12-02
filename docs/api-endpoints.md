# 📡 Referencia de Endpoints de la API — Hercix

> Lista completa de rutas de la API, sacada de los controladores de `backend/src/*/*.controller.ts`.
> Última revisión: 02/12/2026. Si cambias un controlador, actualiza esta tabla.

- **Base local**: `http://localhost:3000/api`
- **Base producción**: `https://<TU-BACKEND>.onrender.com/api`
- **Swagger**: `/api/docs` (solo fuera de producción, o con `SWAGGER_ENABLED=true`)

## Cómo leer la columna "Acceso"

| Valor | Significado |
|---|---|
| Público | Sin token |
| Opcional | Funciona sin token; con token devuelve más datos (`OptionalJwtAuthGuard`) |
| 🔒 Sesión | Cualquier usuario autenticado (token de Auth0 **o** JWT propio) |
| 🔒 ROL, ROL | Además de la sesión, exige uno de esos roles (`RolesGuard`) |

> Todos los guards (`JwtAuthGuard`, `AnyAuthGuard`) aceptan los dos tipos de token: Auth0 (RS256) y JWT propio.
> Enviar: `Authorization: Bearer <token>`.
>
> El rol global **no basta** en las rutas de un gimnasio: el servicio comprueba además que el usuario sea dueño
> (`gym.ownerId`) o entrenador vinculado (`GymTrainer`). `ADMIN` puede todo.

---

## Sistema

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/health` | Público | Estado de la API (healthcheck de Render) |

## Auth (`/auth`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| POST | `/auth/register` | Público (5 cada 10 min) | Registro con email y contraseña. Toda cuenta nueva es `USER`; enviar `role` responde 400 |
| POST | `/auth/login` | Público (5/min por IP + email) | Devuelve `access_token` y `refresh_token` |
| POST | `/auth/refresh` | Público (20/min) | Rota el refresh token: el usado queda revocado y se entrega uno nuevo |
| POST | `/auth/logout` | Público (20/min) | Revoca el refresh token enviado |
| GET | `/auth/me` | 🔒 Sesión | Perfil del usuario autenticado (crea/sincroniza el usuario de Auth0) |
| PATCH | `/auth/profile` | 🔒 Sesión | Completar o editar el perfil |
| POST | `/auth/switch-role` | 🔒 Sesión | Cambiar entre los roles que el usuario ya tiene |
| GET | `/auth/stats` | 🔒 Sesión | Datos del dashboard según el rol |
| POST | `/auth/invite` | 🔒 ADMIN, GYM_OWNER | Invitar a un usuario a la plataforma o a un gimnasio |

## Usuarios y solicitudes de rol (`/users`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/users` | 🔒 ADMIN | Listar usuarios |
| GET | `/users/:id/profile` | 🔒 ADMIN | Perfil completo de un usuario |
| POST | `/users` | 🔒 ADMIN | Crear usuario |
| PATCH | `/users/:id` | 🔒 ADMIN | Editar usuario (rol, estado) |
| DELETE | `/users/:id` | 🔒 ADMIN | Eliminar usuario |
| POST | `/users/role-requests` | 🔒 Sesión | Pedir el rol `GYM_OWNER` o `TRAINER` |
| GET | `/users/role-requests/mine` | 🔒 Sesión | Mi última solicitud de rol |
| GET | `/users/role-requests` | 🔒 ADMIN | Todas las solicitudes |
| PATCH | `/users/role-requests/:id/approve` | 🔒 ADMIN | Aprobar solicitud |
| PATCH | `/users/role-requests/:id/reject` | 🔒 ADMIN | Rechazar solicitud |

## Gimnasios (`/gyms`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/gyms` | Público | Gimnasios activos (filtros opcionales `ownerId`, `trainerUserId`) |
| GET | `/gyms/nearby` | Público | Búsqueda por ubicación (Haversine) |
| GET | `/gyms/admin/all` | 🔒 ADMIN | Todos los gimnasios, cualquier estado |
| GET | `/gyms/mine` | 🔒 GYM_OWNER, ADMIN | Mis gimnasios |
| GET | `/gyms/:id` | Opcional | Detalle de un gimnasio |
| GET | `/gyms/:id/members` | 🔒 GYM_OWNER, ADMIN | Miembros del gimnasio |
| POST | `/gyms` | 🔒 GYM_OWNER, ADMIN | Crear gimnasio |
| PATCH | `/gyms/:id` | 🔒 GYM_OWNER, ADMIN | Editar gimnasio |
| PATCH | `/gyms/:id/status` | 🔒 ADMIN | Activar / suspender |
| DELETE | `/gyms/:id` | 🔒 ADMIN | Eliminar gimnasio |

## Entrenadores (`/trainers`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/trainers` | Público | Listar entrenadores |
| GET | `/trainers/gym/:gymId` | Opcional | Entrenadores de un gimnasio |
| POST | `/trainers/profile` | 🔒 TRAINER, ADMIN | Crear/editar mi perfil de entrenador |
| POST | `/trainers/:gymId/assign` | 🔒 GYM_OWNER, ADMIN | Vincular un entrenador al gimnasio |
| DELETE | `/trainers/:gymId/trainer/:trainerId` | 🔒 GYM_OWNER, ADMIN | Desvincular entrenador |
| POST | `/trainers/:gymId/request` | 🔒 TRAINER, ADMIN | Postularse a un gimnasio |
| GET | `/trainers/my-requests` | 🔒 TRAINER, ADMIN | Mis postulaciones |
| GET | `/trainers/owner/requests` | 🔒 GYM_OWNER, ADMIN | Postulaciones a mis gimnasios |
| POST | `/trainers/owner/requests/:requestId/respond` | 🔒 GYM_OWNER, ADMIN | Aceptar / rechazar postulación |

## Clases y reservas (`/classes`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/classes` | 🔒 Sesión | Listar clases |
| GET | `/classes/:id` | Público | Detalle de una clase |
| POST | `/classes/:gymId` | 🔒 GYM_OWNER, TRAINER, ADMIN | Crear clase |
| PATCH | `/classes/:id` | 🔒 GYM_OWNER, TRAINER, ADMIN | Editar clase |
| DELETE | `/classes/:id` | 🔒 GYM_OWNER, TRAINER, ADMIN | Eliminar clase |
| POST | `/classes/:id/book` | 🔒 USER, ADMIN | Reservar (clases gratuitas; las de pago van por `/payments`) |
| DELETE | `/classes/:id/book` | 🔒 USER, ADMIN | Cancelar mi reserva |
| PATCH | `/classes/reservations/:id/attend` | 🔒 GYM_OWNER, TRAINER, ADMIN | Marcar asistencia |
| PATCH | `/classes/reservations/:id/unattend` | 🔒 GYM_OWNER, TRAINER, ADMIN | Quitar asistencia |
| DELETE | `/classes/reservations/:id` | 🔒 GYM_OWNER, TRAINER, ADMIN | Quitar a un atleta de la clase |

## Membresías (`/memberships`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/memberships/plans` | Opcional | Planes disponibles |
| POST | `/memberships/plans/:gymId` | 🔒 GYM_OWNER, ADMIN | Crear plan |
| PATCH | `/memberships/plans/:planId` | 🔒 GYM_OWNER, ADMIN | Editar plan |
| DELETE | `/memberships/plans/:planId` | 🔒 GYM_OWNER, ADMIN | Eliminar plan |
| POST | `/memberships/subscribe` | 🔒 USER, ADMIN | Suscribirse a un plan gratuito (los planes de pago van por `/payments`) |
| GET | `/memberships/me` | 🔒 Sesión | Mis membresías |
| GET | `/memberships/all` | 🔒 ADMIN | Todas las membresías |

## Marketplace (`/marketplace`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/marketplace/products` | Opcional | Listar productos |
| POST | `/marketplace/products/:gymId` | 🔒 GYM_OWNER, ADMIN | Crear producto |
| PATCH | `/marketplace/products/:id` | 🔒 GYM_OWNER, ADMIN | Editar stock / precio |
| DELETE | `/marketplace/products/:id` | 🔒 GYM_OWNER, ADMIN | Eliminar producto |
| POST | `/marketplace/orders` | 🔒 USER, TRAINER, GYM_OWNER, ADMIN | Crear orden (descuenta stock en transacción) |
| GET | `/marketplace/orders/me` | 🔒 Sesión | Mis órdenes |

## Profesionales (`/professionals`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/professionals` | Público | Listar servicios profesionales |
| GET | `/professionals/:id` | Público | Detalle de un servicio |
| POST | `/professionals` | 🔒 TRAINER, GYM_OWNER, ADMIN | Publicar servicio |
| PATCH | `/professionals/:id` | 🔒 Sesión (dueño del servicio) | Editar servicio |
| DELETE | `/professionals/:id` | 🔒 TRAINER, GYM_OWNER, ADMIN | Eliminar servicio |
| POST | `/professionals/:id/book` | 🔒 Sesión | Reservar cita |
| GET | `/professionals/my-bookings` | 🔒 Sesión | Mis citas como cliente |
| GET | `/professionals/provider/bookings` | 🔒 Sesión | Citas de mis servicios |
| PATCH | `/professionals/bookings/:bookingId/status` | 🔒 Sesión (proveedor) | Confirmar / completar / cancelar cita |
| PATCH | `/professionals/bookings/:bookingId/cancel` | 🔒 Sesión (cliente) | Cancelar mi cita pendiente |

## Eventos (`/events`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/events` | Público | Listar eventos |
| GET | `/events/manage` | 🔒 GYM_OWNER, TRAINER, ADMIN | Eventos que puedo administrar |
| GET | `/events/:id` | Público | Detalle de un evento |
| POST | `/events` | 🔒 GYM_OWNER, TRAINER, ADMIN | Crear evento |
| PATCH | `/events/:id` | 🔒 GYM_OWNER, TRAINER, ADMIN | Editar evento |
| DELETE | `/events/:id` | 🔒 GYM_OWNER, TRAINER, ADMIN | Eliminar evento |

## Pagos — Mercado Pago (`/payments`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| POST | `/payments/mercadopago/membership-checkout` | 🔒 Sesión | Checkout de una membresía |
| POST | `/payments/mercadopago/order-checkout` | 🔒 Sesión | Checkout de una compra del marketplace |
| POST | `/payments/mercadopago/class-checkout` | 🔒 Sesión | Checkout de una clase de pago |
| POST | `/payments/mercadopago/service-checkout` | 🔒 Sesión | Checkout de un servicio profesional |
| POST | `/payments/mercadopago/confirm` | 🔒 Sesión | Confirmar el pago al volver de Mercado Pago |
| GET | `/payments/status/:id` | 🔒 Sesión | Estado de un pago propio |
| POST | `/payments/mercadopago/webhook` | Firma de Mercado Pago (`MercadoPagoSignatureGuard`) | Notificación servidor a servidor |

## Facturas (`/invoices`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/invoices` | 🔒 ADMIN | Todas las facturas |
| GET | `/invoices/user` | 🔒 Sesión | Mis facturas |
| GET | `/invoices/gym/:gymId` | 🔒 ADMIN, GYM_OWNER | Facturas de un gimnasio |
| GET | `/invoices/:id` | 🔒 Sesión (dueño de la factura o del gimnasio, o ADMIN) | Detalle de una factura |

## Analítica (`/analytics`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/analytics/gym/:gymId/dashboard` | 🔒 ADMIN, GYM_OWNER | KPIs del gimnasio (MRR, retención, asistencia) |
| GET | `/analytics/platform/overview` | 🔒 ADMIN | KPIs de toda la plataforma |

## Marketing (`/marketing`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| POST | `/marketing/gym/:gymId/campaigns` | 🔒 ADMIN, GYM_OWNER | Crear y enviar campaña de email (Resend; máx. `MARKETING_MAX_CAMPAIGNS_PER_DAY` por día) |
| GET | `/marketing/gym/:gymId/campaigns` | 🔒 ADMIN, GYM_OWNER | Historial de campañas |
| GET | `/marketing/all-campaigns` | 🔒 ADMIN | Campañas de todos los gimnasios |

## Salud (`/health`) — todas con sesión

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| POST | `/health/metrics` | 🔒 Sesión | Registrar una métrica (peso, entrenamiento, etc.) |
| GET | `/health/metrics` | 🔒 Sesión | Mis métricas |
| GET | `/health/metrics/:userId` | 🔒 Sesión (coach/dueño con acceso) | Métricas de un atleta |
| GET | `/health/goals` | 🔒 Sesión | Mi meta |
| GET | `/health/goals/:userId` | 🔒 Sesión (coach/dueño con acceso) | Meta de un atleta |
| POST | `/health/goals` | 🔒 Sesión | Crear/editar mi meta |
| POST | `/health/recommendations` | 🔒 Sesión (coach) | Dejar una recomendación a un atleta |
| GET | `/health/recommendations/:athleteId` | 🔒 Sesión | Recomendaciones de un atleta |
| GET | `/health/coach/athletes` | 🔒 Sesión (coach) | Mis atletas |
| GET | `/health/owner/stats` | 🔒 Sesión (dueño) | Resumen de salud de mis gimnasios |
| GET | `/health/admin/met` | 🔒 ADMIN | Tabla de valores MET |
| POST | `/health/admin/met` | 🔒 ADMIN | Crear/editar valor MET |
| DELETE | `/health/admin/met/:id` | 🔒 ADMIN | Eliminar valor MET |

## Wearables (`/wearables`) — todas con sesión

> Las rutas se llaman `fitbit/*` por historia, pero la integración actual usa **OAuth2 de Google (Google Fit)**
> (`backend/src/wearables/google-health.service.ts`). Hoy no hay pantalla en el frontend que las use.

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| POST | `/wearables/sync` | 🔒 Sesión | Guardar métricas enviadas por el cliente |
| GET | `/wearables/metrics` | 🔒 Sesión | Historial de métricas |
| GET | `/wearables/connections` | 🔒 Sesión | Conexiones activas |
| GET | `/wearables/fitbit/auth-url` | 🔒 Sesión | URL de autorización de Google |
| POST | `/wearables/fitbit/callback` | 🔒 Sesión | Canjear `code` por tokens |
| POST | `/wearables/fitbit/sync` | 🔒 Sesión | Traer datos reales del proveedor |
| GET | `/wearables/fitbit/status` | 🔒 Sesión | Estado de la conexión |
| DELETE | `/wearables/fitbit/disconnect` | 🔒 Sesión | Desconectar y borrar tokens |

## Recomendaciones IA (`/recommendations`)

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/recommendations` | 🔒 Sesión | Recomendaciones personalizadas (Gemini) |
| POST | `/recommendations/chat` | 🔒 Sesión (10/min) | Chat con el asistente deportivo |

## Notificaciones (`/notifications`) — todas con sesión

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| GET | `/notifications` | 🔒 Sesión | Mis notificaciones |
| PATCH | `/notifications/:id/read` | 🔒 Sesión | Marcar una como leída |
| PATCH | `/notifications/read-all` | 🔒 Sesión | Marcar todas como leídas |

## Soporte (`/tickets`) — todas con sesión

| Método | Endpoint | Acceso | Descripción |
|---|---|---|---|
| POST | `/tickets` | 🔒 Sesión | Abrir ticket de soporte |
| GET | `/tickets/mine` | 🔒 Sesión | Mis tickets |
| GET | `/tickets` | 🔒 ADMIN | Todos los tickets |
| GET | `/tickets/stats` | 🔒 ADMIN | Estadísticas de soporte |
| PATCH | `/tickets/:id/reply` | 🔒 ADMIN | Responder ticket |
| PATCH | `/tickets/:id/status` | 🔒 ADMIN | Cambiar estado |
| DELETE | `/tickets/:id` | 🔒 ADMIN | Eliminar ticket |

---

## Límites de peticiones

Hay un límite general de **300 peticiones por minuto por IP** (ajustable con `THROTTLE_LIMIT`), más los límites
por ruta indicados arriba (`backend/src/common/security/throttle.ts`). Al superarlo la API responde **429**.
