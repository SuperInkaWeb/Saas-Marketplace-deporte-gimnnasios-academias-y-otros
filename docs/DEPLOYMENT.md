# 🚀 Guía de Despliegue — Hercix Platform

> Instrucciones para desplegar el sistema completo en producción.
> Última revisión: 02/12/2026.

---

## 📋 Servicios de Producción Actuales

| Servicio | Plataforma | URL |
|---|---|---|
| **Backend API** | Render | `https://<TU-BACKEND>.onrender.com/api` |
| **Frontend** | Vercel | https://hercix.com |
| **Base de Datos** | Neon PostgreSQL | Panel: console.neon.tech |
| **Identidad** | Auth0 | Panel: manage.auth0.com |

> El acceso a los paneles de Render y Vercel de producción lo administra el responsable de la plataforma. Pide los cambios de configuración por ese canal.

---

## 1️⃣ Despliegue del Backend (NestJS en Render)

Configuración del servicio (la misma que declara `render.yaml`):

- **Root Directory**: `backend`
- **Runtime**: `Node`
- **Build Command**: `npm install --include=dev && npx prisma generate && npm run build`
- **Start Command**: `npx prisma db push && node dist/src/main`
- **Health Check Path** (recomendado): `/api/health`

> ⚠️ El Start Command aplica `schema.prisma` a la base con `prisma db push` en **cada** arranque. Un cambio de schema que borre columnas o tablas se aplica en producción al desplegar: revísalo antes de mergear.

Render redespliega automáticamente con cada push a `main`. Para redesplegar a mano: servicio → **Manual Deploy** → **Deploy latest commit**.

---

## 2️⃣ Despliegue del Frontend (React en Vercel)

- **Root Directory**: `frontend`
- **Framework Preset**: `Vite`
- **Build Command**: `npm run build`
- **Output Directory**: `dist`
- `frontend/vercel.json` define el rewrite de SPA a `index.html` y las cabeceras de seguridad (CSP en modo informe).

Vercel redespliega automáticamente con cada push a `main` y crea una vista previa por PR.

---

## 3️⃣ Conexión Backend ↔ Frontend

### CORS
El backend solo acepta peticiones de navegador desde (`backend/src/app.setup.ts`):
- `https://hercix.com` y `https://www.hercix.com`
- el valor de `FRONTEND_URL`
- `http://localhost:5173`, `http://localhost:5174`, `http://localhost:3000`

Las vistas previas de Vercel (`*.vercel.app`) **no** están permitidas salvo que se ponga su URL en `FRONTEND_URL`. Webhooks y llamadas servidor a servidor no envían `Origin` y no se ven afectados.

### URL de la API en el frontend
Todas las llamadas usan `frontend/src/api/api-client.ts`, con `baseURL = VITE_API_URL`.

---

## 4️⃣ Variables de Entorno Completas

### Backend (`backend/.env` / Render)

La plantilla comentada es `backend/.env.example`.

| Variable | Obligatoria | Uso |
|---|---|---|
| `DATABASE_URL` | Sí | Neon, conexión con pooler |
| `DIRECT_URL` | Sí | Neon, conexión directa (Prisma) |
| `JWT_SECRET` | Sí | Firma del access token propio |
| `JWT_REFRESH_SECRET` | Sí | Firma del refresh token (distinta de la anterior) |
| `JWT_EXPIRES_IN` | No | Duración del access token (si falta: `15m`) |
| `JWT_REFRESH_EXPIRES_IN` | No | Duración del refresh token (si falta: `7d`) |
| `NODE_ENV` | Sí | `production` en Render (desactiva Swagger) |
| `PORT` | No | Render lo asigna |
| `FRONTEND_URL` | Sí | Origen extra permitido por CORS y URL de retorno de Mercado Pago |
| `BACKEND_URL` | Sí (pagos) | URL pública https del backend, para el webhook de Mercado Pago |
| `AUTH0_DOMAIN` | Sí | Dominio del tenant de Auth0 |
| `AUTH0_AUDIENCE` | Sí | Identificador de la API en Auth0 |
| `MP_ACCESS_TOKEN` | Sí (pagos) | Token de Mercado Pago (`APP_USR-…` en producción, `TEST-…` en local) |
| `MP_WEBHOOK_SECRET` | Sí (pagos) | Clave del webhook; sin ella se rechazan las notificaciones |
| `MP_FORCE_AUTO_RETURN` | No | `true` para forzar `auto_return` aunque `FRONTEND_URL` no sea https |
| `RESEND_API_KEY` | Sí (email) | Envío de emails |
| `RESEND_FROM_EMAIL`, `RESEND_FROM_NAME` | No | Remitente |
| `MARKETING_MAX_CAMPAIGNS_PER_DAY` | No | Campañas por gimnasio en 24 h (si falta: 10) |
| `GEMINI_API_KEY` | No | IA; sin ella responde con un texto básico |
| `GEMINI_MODEL` | No | Modelo de Gemini (si falta: `gemini-3.5-flash`) |
| `GOOGLE_HEALTH_CLIENT_ID`, `GOOGLE_HEALTH_CLIENT_SECRET` | No | Wearables (OAuth2 de Google) |
| `THROTTLE_LIMIT` | No | Peticiones por minuto por IP (si falta: 300) |
| `TRUST_PROXY_HOPS` | No | Proxies delante de la API (si falta: 1, el de Render) |
| `SWAGGER_ENABLED` | No | `true` para ver Swagger en producción |

Al arrancar, el backend avisa en los logs si falta la configuración de Mercado Pago (como error en producción); no detiene la API.

> `render.yaml` todavía lista variables que el código ya no usa (`PAYME_*`, `SMTP_*`, `FITBIT_*`). Se pueden ignorar.

### Frontend (`frontend/.env` / Vercel)

| Variable | Uso |
|---|---|
| `VITE_API_URL` | URL de la API, terminada en `/api` |
| `VITE_AUTH0_DOMAIN` | Dominio del tenant de Auth0 |
| `VITE_AUTH0_CLIENT_ID` | Client ID de la aplicación SPA en Auth0 |
| `VITE_AUTH0_AUDIENCE` | Mismo valor que `AUTH0_AUDIENCE` del backend |
| `VITE_HERCIX_LEAGUE` | `off` oculta los banners de HERCIX League |
| `VITE_CARTO_API_KEY` | Opcional, capas de mapa |

> Las variables `VITE_*` se incrustan en el build: cambiarlas en Vercel requiere redesplegar.

---

## 5️⃣ Base de Datos — Neon

1. En [console.neon.tech](https://console.neon.tech): proyecto → **Connect** → copia la cadena con pooler (`DATABASE_URL`) y la directa (`DIRECT_URL`).
2. Aplica el schema desde `backend/`:
   ```bash
   npx prisma db push
   ```
   El repositorio usa `db push`, no `prisma migrate`. La carpeta `prisma/migrations/` es solo de referencia.

> ⚠️ Para pruebas usa una **rama** de Neon, nunca la rama de producción. Para limpiar, borra la rama, **nunca el proyecto**: borrar el proyecto elimina también producción. Ver [DATABASE_BACKUP.md](./DATABASE_BACKUP.md).

---

## 6️⃣ Auth0

En la aplicación SPA de Auth0 registra, para local y para producción:
- **Allowed Callback URLs**, **Allowed Logout URLs** y **Allowed Web Origins**: `http://localhost:5173` y `https://hercix.com`

La API de Auth0 debe usar **RS256** y su identificador va en `AUTH0_AUDIENCE` / `VITE_AUTH0_AUDIENCE`. Los roles se inyectan en el token con una Action: ver [GUIA_ROLES_AUTH0.md](../GUIA_ROLES_AUTH0.md).

---

## 7️⃣ Mercado Pago

1. En el panel de Mercado Pago → credenciales de producción → `MP_ACCESS_TOKEN`.
2. **Webhooks**: URL `https://<TU-BACKEND>.onrender.com/api/payments/mercadopago/webhook`, evento *Pagos*; copia la clave secreta en `MP_WEBHOOK_SECRET`.
3. `BACKEND_URL` y `FRONTEND_URL` deben ser https en producción.

---

## 8️⃣ Mantenimiento en Producción

- **Logs del backend**: Render → servicio → **Logs**. Los 429 del limitador se registran con la IP.
- **Monitoreo de la BD**: Neon Console → proyecto → **Monitoring**.
- **Cold start**: el plan gratuito de Render pausa el servicio tras ~15 min sin tráfico; la primera petición tarda unos 30 s. Neon también suspende el cómputo inactivo (unos segundos de arranque).

---

## ✅ Verificación del Despliegue

```bash
# La API responde
curl https://<TU-BACKEND>.onrender.com/api/health

# Login con una cuenta de prueba (JWT propio)
curl -X POST https://<TU-BACKEND>.onrender.com/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email":"<EMAIL_DE_PRUEBA>","password":"<PASSWORD>"}'
```
Después prueba en https://hercix.com el login con Auth0 y el dashboard de cada rol.
