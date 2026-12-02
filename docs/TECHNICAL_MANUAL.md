# 🏗️ Manual Técnico — Hercix Platform

> Arquitectura, módulos, autenticación, flujos clave y calidad del código.
> Última revisión: 02/12/2026.

---

## 1. Visión General del Sistema

**Hercix** es una plataforma SaaS multi-tenant + Marketplace para el sector deportivo. Permite a gimnasios, academias y centros fitness gestionar sus operaciones desde una sola aplicación.

### Modelo Multi-tenant
- **Un solo backend y una sola base de datos** sirven a todos los gimnasios.
- Las entidades de un negocio (`Class`, `Product`, `MembershipPlan`, `Order`, `Invoice`, `MarketingCampaign`, `CrmNote`, etc.) cuelgan de `Gym` mediante `gym_id`.
- El aislamiento lo hace el **backend**, no la base de datos (no hay Row Level Security): cada endpoint de un gimnasio comprueba que el usuario sea su dueño (`gym.ownerId`) o un entrenador vinculado (`GymTrainer`). El rol global por sí solo no da acceso.
- Un `GYM_OWNER` puede tener varios gimnasios. `ADMIN` ve y gestiona toda la plataforma.

---

## 2. Arquitectura del Sistema

```
┌─────────────────────────────────────────────────────────────────────┐
│                         CLIENTE (Browser)                           │
│          React 19 + Vite 8 + TailwindCSS 4 + Framer Motion          │
│                  https://hercix.com  (Vercel)                       │
└───────────────┬─────────────────────────────────┬───────────────────┘
                │ Login (Universal Login)          │ HTTPS / REST (JSON)
                ▼                                  │ Authorization: Bearer <token>
        ┌──────────────┐                           │
        │    Auth0     │  token RS256              │
        └──────────────┘                           ▼
┌─────────────────────────────────────────────────────────────────────┐
│                      BACKEND (Render)                               │
│              NestJS 11 + TypeScript 5 — prefijo /api                │
│                                                                     │
│  helmet · CORS (hercix.com) · ValidationPipe · Throttler (429)      │
│                                                                     │
│  auth · users · gyms · trainers · classes · memberships ·           │
│  marketplace · professionals · events · payments · invoices ·       │
│  analytics · marketing · health · wearables · recommendations ·     │
│  notifications · tickets                                            │
│                                                                     │
│                    Prisma 6 (PrismaService global)                  │
└──────────────────────────┬──────────────────────────────────────────┘
                           │ SSL / TLS
┌──────────────────────────▼──────────────────────────────────────────┐
│                   BASE DE DATOS (Neon PostgreSQL)                   │
│         DATABASE_URL (pooler) · DIRECT_URL (conexión directa)       │
└─────────────────────────────────────────────────────────────────────┘

SERVICIOS EXTERNOS:
  ├── Auth0               → Identidad principal (login, roles en el token)
  ├── Mercado Pago        → Checkout de membresías, compras, clases y servicios
  ├── Resend API          → Emails transaccionales y campañas
  ├── Google Gemini API   → Recomendaciones y chat deportivo
  ├── Google OAuth2 (Fit) → Wearables (solo API, sin pantalla hoy)
  └── OpenStreetMap       → Mapas, geocodificación (Nominatim) y rutas (OSRM) desde el frontend
```

---

## 3. Módulos del Backend

Cada módulo vive en `backend/src/<módulo>/` con `*.module.ts`, `*.controller.ts`, `*.service.ts` y `dto/`.

```
backend/src/
├── main.ts             Arranque: prefijo /api, límite 10 MB, ValidationPipe, aviso de config de pagos
├── app.setup.ts        helmet, CORS y Swagger (compartido con los tests)
├── common/             Acceso a gimnasios (CommonAccessModule) y throttling (security/throttle.ts)
├── prisma/             PrismaService global
├── auth/               Registro, login, refresh/logout, /auth/me, guards y estrategias (Auth0 + JWT)
├── users/              Gestión de usuarios (ADMIN) y solicitudes de rol
├── gyms/               CRUD de gimnasios, miembros, estado, búsqueda por cercanía
├── trainers/           Perfiles de entrenador, vínculo y postulaciones a gimnasios
├── classes/            Clases, reservas y asistencia
├── memberships/        Planes y suscripciones
├── marketplace/        Productos, stock y órdenes
├── professionals/      Servicios profesionales y citas
├── events/             Torneos, eventos y masterclasses
├── payments/           Mercado Pago: checkouts, confirmación y webhook firmado
├── invoices/           Facturas
├── analytics/          KPIs de gimnasio y de plataforma
├── marketing/          Campañas de email (Resend)
├── health/             Métricas de salud, metas, valores MET, seguimiento del coach
├── wearables/          OAuth2 de Google (Google Fit) y métricas sincronizadas
├── recommendations/    IA con Gemini (recomendaciones y chat)
├── notifications/      Notificaciones en la plataforma y servicio de email
├── tickets/            Tickets de soporte
└── health check        GET /api/health (app.controller.ts)
```

---

## 4. Base de Datos

`backend/prisma/schema.prisma` es la fuente de verdad. El esquema se aplica con **`prisma db push`** (también al arrancar en Render). La carpeta `prisma/migrations/` contiene SQL de referencia de cambios pasados, pero el despliegue no usa `prisma migrate`.

### Modelos principales

```
User ─┬─ Gym (ownerId, GYM_OWNER) ─┬─ GymTrainer ── TrainerProfile ── User (TRAINER)
      │                            ├─ GymTrainerRequest (postulaciones)
      │                            ├─ Class ── Reservation ── User
      │                            ├─ MembershipPlan ── UserMembership ── User
      │                            ├─ Product ── OrderItem ── Order ── User
      │                            ├─ Invoice · MarketingCampaign · CrmNote
      │                            ├─ VendorApplication · SponsorshipDeal ── Sponsor
      │                            └─ Invitation
      ├─ Payment (Mercado Pago: membresía, orden, clase o servicio)
      ├─ ProfessionalService ── ProfessionalBooking · ProviderSchedule
      ├─ RefreshToken · RoleRequest · AuditLog · Notification · SupportTicket
      ├─ HealthMetric · UserGoal · CoachRecommendation   (ActivityMET: tabla de referencia)
      └─ WearableConnection · WearableMetric
Event
```

---

## 5. Endpoints de la API

La lista completa, con el acceso exigido en cada ruta, está en **[api-endpoints.md](./api-endpoints.md)**.

- **Base local**: `http://localhost:3000/api`
- **Base producción**: `https://<TU-BACKEND>.onrender.com/api`
- **Swagger**: `/api/docs`, solo cuando `NODE_ENV` no es `production` o con `SWAGGER_ENABLED=true`

---

## 6. Autenticación y Autorización

### Dos tipos de token, ambos activos
| Tipo | Quién lo emite | Estrategia | Uso |
|---|---|---|---|
| **Auth0** (RS256) | Auth0 | `auth/strategies/auth0-jwt.strategy.ts` | Camino principal del frontend |
| **JWT propio** (HS256) | `/auth/login` del backend | `auth/strategies/jwt.strategy.ts` | Cuentas antiguas con email y contraseña |

- `JwtAuthGuard` y `AnyAuthGuard` aceptan **los dos** tokens; rechazan cuentas desactivadas (`isActive = false`).
- Los roles de Auth0 llegan en el claim `https://hercix.com/roles` (ver `GUIA_ROLES_AUTH0.md`). La primera vez, `findOrCreateAuth0User` crea el usuario local.
- `OptionalJwtAuthGuard`: rutas públicas que devuelven más datos si hay sesión.

### Roles
`ADMIN`, `GYM_OWNER`, `TRAINER`, `USER`. Se exigen con `@Roles(...)` + `RolesGuard`, siempre **después** del guard de autenticación.

- Toda cuenta nueva es `USER` (enviar `role` en `/auth/register` responde 400).
- Para ser `GYM_OWNER` o `TRAINER` se pide con `POST /users/role-requests` y un `ADMIN` la aprueba. Un rol rechazado o revocado se puede volver a pedir.
- Un `ADMIN` no puede modificar ni eliminar a otro `ADMIN`, ni cambiar su propio rol o desactivarse. Máximo 4 administradores.

### Flujo con Auth0 (frontend)
```
1. El usuario inicia sesión en Auth0 (@auth0/auth0-react)
2. Frontend: getAccessTokenSilently() → guarda el token → GET /auth/me
3. Backend valida la firma RS256 con las claves públicas (JWKS) de Auth0
4. /auth/me devuelve el usuario local con su rol → el frontend redirige:
   ADMIN → /super-admin · GYM_OWNER → /owner-dashboard · TRAINER → /coach-dashboard · USER → /dashboard
```
Código: `frontend/src/context/AuthProvider.tsx` (proveedor) y `frontend/src/context/auth-context.ts` (contexto y hook `useAuth`). El cliente HTTP es `frontend/src/api/api-client.ts`.

### Flujo con JWT propio
```
1. POST /auth/login → { access_token, refresh_token }
2. Cada petición: Authorization: Bearer <access_token>
3. access_token dura JWT_EXPIRES_IN (si falta: 15m)
4. POST /auth/refresh con el refresh_token → par nuevo; el refresh usado queda revocado (rotación)
5. refresh_token dura JWT_REFRESH_EXPIRES_IN (si falta: 7d); se guarda hasheado en la tabla refresh_tokens
6. POST /auth/logout revoca el refresh_token
```

---

## 7. Flujos Clave

### Pago con Mercado Pago
```
1. El frontend llama a /payments/mercadopago/{membership|order|class|service}-checkout
   → el backend crea un Payment PENDING y una preferencia en Mercado Pago → devuelve la URL de pago
2. El usuario paga en Mercado Pago y vuelve a /payment/success | /payment/failure | /payment/pending
3. Dos caminos confirman el pago (el que llegue primero; el otro no repite efectos):
   a. Frontend: POST /payments/mercadopago/confirm con el paymentId de la URL
   b. Mercado Pago: POST /payments/mercadopago/webhook, validado con MP_WEBHOOK_SECRET
4. Al aprobarse se activa la membresía (con su factura), la orden, la reserva o la cita
```
Las clases y planes **gratuitos** se reservan directo (`/classes/:id/book`, `/memberships/subscribe`); si tienen precio, esos endpoints responden 400 y hay que pasar por Mercado Pago.

### Compra en el Marketplace
```
POST /marketplace/orders { items: [{ productId, quantity }] }
→ verifica y descuenta stock en una transacción → crea Order + OrderItems
```

### Wearables (Google OAuth2)
```
1. GET /wearables/fitbit/auth-url → URL de accounts.google.com
2. El usuario autoriza → vuelve con ?code=...
3. POST /wearables/fitbit/callback → guarda tokens en wearable_connections
4. POST /wearables/fitbit/sync → Google Fit (pasos, calorías, ritmo cardíaco, sueño) → wearable_metrics
5. Si el token venció, se renueva con el refresh token
```
Las rutas conservan el nombre `fitbit` por historia. Hoy ninguna pantalla del frontend las usa.

---

## 8. Seguridad

- **Contraseñas**: bcrypt.
- **Tokens**: Auth0 RS256 validado con JWKS; JWT propio con access corto y refresh con rotación y revocación.
- **CORS**: solo `https://hercix.com`, `https://www.hercix.com`, `FRONTEND_URL` y localhost (`backend/src/app.setup.ts`).
- **Cabeceras**: `helmet` en la API; cabeceras de seguridad y CSP (en modo informe) en `frontend/vercel.json`.
- **Límite de peticiones**: 300/min por IP en general; login 5/min (por IP + email), registro 5 cada 10 min, refresh 20/min, chat IA 10/min. Responde 429.
- **Validación**: `ValidationPipe` global con `whitelist` y `forbidNonWhitelisted` → un campo no esperado responde 400.
- **Webhook de pagos**: firma verificada con `MP_WEBHOOK_SECRET` (`MercadoPagoSignatureGuard`).
- **Swagger** desactivado en producción salvo `SWAGGER_ENABLED=true`.
- **Datos personales**: los listados públicos no muestran emails y los logs de login no guardan datos personales.
- **SQL**: Prisma usa consultas parametrizadas.

---

## 9. Calidad del Código y CI

`.github/workflows/ci.yml` corre en cada PR y en cada push a `main`. No usa secretos ni toca producción.

| Job | Pasos |
|---|---|
| Backend | `npm ci` → `prisma validate` → `prisma generate` → ESLint **sin avisos** → `npm run build` → `jest --ci` |
| Frontend | `npm ci` → ESLint **sin avisos** → `npm run build` |

Para revisar localmente antes de abrir un PR:
```bash
cd backend  && npm run lint -- --max-warnings=0 && npm run build && npm test
cd frontend && npm run lint -- --max-warnings=0 && npm run build
```
`npm run lint` solo revisa; `npm run lint:fix` (backend) corrige lo automático. En el backend, las reglas `no-unsafe-*` aplican al código de la app; evita `any` y usa los tipos compartidos (`AuthenticatedUser` en el backend, `ApiError` y los tipos de `frontend/src/types` en el frontend).

---

## 10. Variables de Entorno

- Backend: `backend/.env.example` (lista completa comentada). Resumen en [DEPLOYMENT.md](./DEPLOYMENT.md).
- Frontend: `frontend/.env.example` + `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE`.
