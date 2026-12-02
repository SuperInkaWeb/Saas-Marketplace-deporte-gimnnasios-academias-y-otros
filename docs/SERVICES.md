# 🔌 Servicios Externos — Hercix Platform

> Servicios de terceros que usa Hercix, para qué y cómo se configuran.
> Última revisión: 02/12/2026. La lista completa de variables está en [DEPLOYMENT.md](./DEPLOYMENT.md).
>
> Este repositorio es **público**: aquí solo van marcadores, nunca IDs de proyecto, dominios de tenant ni claves reales.

---

## Resumen de Servicios

| Servicio | Propósito | Obligatorio |
|---|---|---|
| **Render** | Hosting del backend (NestJS) | Sí |
| **Vercel** | Hosting del frontend (React) | Sí |
| **Neon PostgreSQL** | Base de datos | Sí |
| **Auth0** | Identidad: login y roles | Sí |
| **Mercado Pago** | Pagos de membresías, compras, clases y servicios | Sí, para cobrar |
| **Resend** | Emails transaccionales y campañas | Sí, para enviar emails |
| **Google Gemini API** | Recomendaciones y chat deportivo | No (sin clave responde con un texto básico) |
| **Google OAuth2 (Google Fit)** | Wearables | No (solo API, sin pantalla hoy) |
| **OpenStreetMap** | Mapas, geocodificación (Nominatim) y rutas (OSRM) | Lo usa el frontend, sin clave |

Los planes y límites gratuitos de cada proveedor cambian; revísalos en su panel.

---

## 1. Render — Backend

- Configuración: ver [DEPLOYMENT.md](./DEPLOYMENT.md).
- Plan gratuito: el servicio se pausa tras ~15 min sin tráfico (la primera petición tarda ~30 s).
- Acceso al panel: lo administra el responsable de la plataforma.

## 2. Vercel — Frontend

- Framework Vite, Root Directory `frontend`, salida `dist`.
- `frontend/vercel.json`: rewrite de SPA y cabeceras de seguridad.
- Variables: `VITE_API_URL`, `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE`, `VITE_HERCIX_LEAGUE`.

## 3. Neon — PostgreSQL

```bash
# Con pooler (uso normal del backend)
DATABASE_URL="postgresql://neondb_owner:<PASSWORD>@<HOST>-pooler.<REGION>.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
# Conexión directa (Prisma)
DIRECT_URL="postgresql://neondb_owner:<PASSWORD>@<HOST>.<REGION>.aws.neon.tech/neondb?sslmode=require&channel_binding=require"
```

- Nuevas credenciales: proyecto → **Connect**. Si cambias la contraseña del rol, actualiza `DATABASE_URL` y `DIRECT_URL` en Render.
- Para pruebas crea una **rama**; no apuntes pruebas a la rama de producción.

## 4. Auth0 — Identidad

- Proveedor de identidad **principal**. El frontend usa `@auth0/auth0-react`; el backend valida los tokens RS256 con las claves públicas del tenant.
- Backend: `AUTH0_DOMAIN`, `AUTH0_AUDIENCE`. Frontend: `VITE_AUTH0_DOMAIN`, `VITE_AUTH0_CLIENT_ID`, `VITE_AUTH0_AUDIENCE`.
- Roles en el token (claim `https://hercix.com/roles`): ver [GUIA_ROLES_AUTH0.md](../GUIA_ROLES_AUTH0.md).
- Las cuentas antiguas con email y contraseña siguen funcionando con el JWT propio del backend.

## 5. Mercado Pago — Pagos

```env
MP_ACCESS_TOKEN=""        # TEST-… en local, APP_USR-… en producción
MP_WEBHOOK_SECRET=""      # Clave secreta del webhook (obligatoria en producción)
BACKEND_URL=""            # https en producción
```

- Webhook: `https://<TU-BACKEND>.onrender.com/api/payments/mercadopago/webhook`.
- Código: `backend/src/payments/` (checkouts, confirmación, webhook con firma verificada).
- Retorno al frontend: `/payment/success`, `/payment/failure`, `/payment/pending`.

> Pay-Me (gateway anterior) ya no se usa en el código. Si aún hay variables `PAYME_*` en Render se pueden retirar.

## 6. Resend — Email

```env
RESEND_API_KEY="re_..."
RESEND_FROM_EMAIL="onboarding@resend.dev"   # o un remitente de un dominio verificado
RESEND_FROM_NAME="Hercix"
```

- Para enviar desde un dominio propio: Resend → **Domains** → verifica los registros DNS.
- Código: `backend/src/notifications/email.service.ts` (transaccionales) y `backend/src/marketing/marketing.service.ts` (campañas, máx. `MARKETING_MAX_CAMPAIGNS_PER_DAY` por gimnasio al día).

## 7. Google Gemini API — IA

```env
GEMINI_API_KEY="AIza..."
GEMINI_MODEL=""           # si falta: gemini-3.5-flash
```

- Clave en [aistudio.google.com/app/apikey](https://aistudio.google.com/app/apikey).
- Google retira modelos con el tiempo; si el chat empieza a responder siempre con el texto de respaldo, revisa `GEMINI_MODEL`.
- Código: `backend/src/recommendations/`.

## 8. Google OAuth2 (Google Fit) — Wearables

```env
GOOGLE_HEALTH_CLIENT_ID=""
GOOGLE_HEALTH_CLIENT_SECRET=""
```

- Cliente OAuth tipo *Web application* en Google Cloud Console, con la URL de retorno del frontend.
- Lee actividad, ritmo cardíaco y sueño. Código: `backend/src/wearables/google-health.service.ts`.
- Las rutas de la API se llaman `fitbit/*` por historia; la integración con Fitbit ya no existe.

---

## 📋 Checklist para un Despliegue Nuevo

- [ ] **Neon**: proyecto o rama → `DATABASE_URL` y `DIRECT_URL`
- [ ] **Auth0**: aplicación SPA + API RS256 + Action de roles
- [ ] **Mercado Pago**: `MP_ACCESS_TOKEN`, webhook y `MP_WEBHOOK_SECRET`
- [ ] **Resend**: `RESEND_API_KEY` (y dominio verificado)
- [ ] **Gemini**: `GEMINI_API_KEY` (opcional)
- [ ] **Render**: servicio con todas las variables del backend
- [ ] **Vercel**: `VITE_API_URL` y `VITE_AUTH0_*`
- [ ] `npx prisma db push` contra la base nueva
- [ ] `curl .../api/health` responde y el login funciona en el navegador
