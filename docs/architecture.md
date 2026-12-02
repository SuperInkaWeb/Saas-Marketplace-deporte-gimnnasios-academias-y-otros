# Hercix — Arquitectura (resumen)

> Resumen de una página. El detalle está en [TECHNICAL_MANUAL.md](./TECHNICAL_MANUAL.md).
> Última revisión: 02/12/2026.

## Visión general

SaaS multi-tenant + Marketplace para el sector deportivo (gimnasios, academias, centros fitness).
Monorepo con dos aplicaciones que se despliegan por separado:

| Carpeta | Aplicación | Despliegue |
|---|---|---|
| `backend/` | API REST NestJS 11 + Prisma 6, prefijo `/api` | Render |
| `frontend/` | SPA React 19 + Vite 8 + TailwindCSS 4 | Vercel (`hercix.com`) |

## Stack

| Capa | Tecnología |
|---|---|
| Backend | NestJS 11, TypeScript 5, Node.js 22 (CI) |
| Frontend | React 19, Vite 8, TailwindCSS 4, Framer Motion, React Router 7, Leaflet |
| Base de datos | PostgreSQL en Neon |
| ORM | Prisma 6 (`prisma db push`) |
| Identidad | Auth0 (principal) + JWT propio (cuentas antiguas) |
| Pagos | Mercado Pago |
| Email | Resend |
| IA | Google Gemini |

## Diagrama

```
┌──────────────────────┐   HTTPS / REST (JSON)   ┌──────────────────────────┐
│  React SPA (Vercel)  │ ◄─────────────────────► │  NestJS API (Render)     │
│  hercix.com          │   Bearer <token>        │  /api                    │
└──────────┬───────────┘                         └────────────┬─────────────┘
           │ login                                            │ Prisma
     ┌─────▼─────┐                                 ┌──────────▼───────────┐
     │   Auth0   │                                 │  PostgreSQL (Neon)   │
     └───────────┘                                 └──────────────────────┘
```

## Flujo de una petición

1. El usuario inicia sesión con Auth0; el frontend obtiene el token y llama a `GET /auth/me`.
2. Cada petición lleva `Authorization: Bearer <token>`.
3. El guard (`JwtAuthGuard` / `AnyAuthGuard`) valida el token, sea de Auth0 o JWT propio, y carga el usuario.
4. `RolesGuard` comprueba el rol; el servicio comprueba además el acceso al gimnasio (dueño o entrenador vinculado).
5. El servicio lee/escribe con Prisma y la respuesta vuelve en JSON.

## Multi-tenancy

- Esquema compartido: todos los gimnasios en la misma base.
- Los datos de un negocio llevan `gym_id`; el aislamiento lo aplica el backend comprobando `gym.ownerId` o `GymTrainer`.
- `ADMIN` ve toda la plataforma.

## Entornos

| Entorno | Backend | Frontend |
|---|---|---|
| Desarrollo | `http://localhost:3000/api` | `http://localhost:5173` |
| Producción | `https://<TU-BACKEND>.onrender.com/api` | `https://hercix.com` |
