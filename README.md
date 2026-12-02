# 🏋️ Hercix — Plataforma SaaS & Marketplace Deportivo

> **Plataforma multi-tenant** para gestión integral de gimnasios, academias deportivas y centros fitness. Incluye SaaS de gestión + Marketplace integrado + pagos con Mercado Pago + IA de recomendaciones.

[![CI](https://github.com/SuperInkaWeb/Saas-Marketplace-deporte-gimnnasios-academias-y-otros/actions/workflows/ci.yml/badge.svg)](https://github.com/SuperInkaWeb/Saas-Marketplace-deporte-gimnnasios-academias-y-otros/actions/workflows/ci.yml)
[![Deploy Status](https://img.shields.io/badge/Backend-Render-46E3B7?logo=render)](https://render.com)
[![Frontend](https://img.shields.io/badge/Frontend-Vercel-black?logo=vercel)](https://hercix.com)
[![DB](https://img.shields.io/badge/Database-Neon_PostgreSQL-00E5A0?logo=postgresql)](https://neon.tech)

---

## 🌐 URLs de Producción

| Servicio | URL |
|---|---|
| **Frontend (Producción)** | https://hercix.com |
| **Backend API (Render)** | Ver el panel de Render (variable `VITE_API_URL` del frontend) |
| **API Docs (Swagger)** | `/api/docs` (solo en desarrollo o con `SWAGGER_ENABLED=true`) |

---

## 🗂️ Estructura del Repositorio

```
hercix-platform/
├── backend/          # API NestJS (TypeScript)
│   ├── src/          # Un módulo por dominio (auth, gyms, classes, payments...)
│   ├── prisma/       # schema.prisma (fuente de verdad) y seed-commercial.ts
│   ├── test/         # Pruebas e2e
│   └── .env.example  # Variables de entorno (plantilla)
├── frontend/         # React + Vite + TailwindCSS
│   ├── src/          # Páginas, componentes, contexto de auth, cliente de API
│   ├── vercel.json   # Rewrites de SPA y cabeceras de seguridad
│   └── .env.example  # Variables de entorno (plantilla)
├── docs/             # Documentación técnica y de usuario
├── .github/workflows/ci.yml  # CI: lint, compilación y pruebas en cada PR
└── render.yaml       # Blueprint de Render
```

---

## ⚡ Stack Tecnológico

| Capa | Tecnología |
|---|---|
| **Backend** | NestJS 11, TypeScript 5 |
| **Frontend** | React 19, Vite 8, TailwindCSS 4, Framer Motion, React Router 7 |
| **Base de Datos** | PostgreSQL (Neon Cloud) |
| **ORM** | Prisma 6 |
| **Autenticación** | Auth0 (principal) + JWT propio con refresh tokens (cuentas antiguas) |
| **Pagos** | Mercado Pago |
| **Email** | Resend API |
| **IA** | Google Gemini API |
| **Mapas** | Leaflet + OpenStreetMap |
| **Deploy** | Render (backend), Vercel (frontend) |
| **CI** | GitHub Actions (Node.js 22) |

---

## 🚀 Inicio Rápido — Desarrollo Local

### Pre-requisitos
- Node.js 22 (el que usa la CI)
- npm 10+
- PostgreSQL 15+ (o una rama de Neon **que no sea producción**)

### 1. Clonar el repositorio
```bash
git clone https://github.com/SuperInkaWeb/Saas-Marketplace-deporte-gimnnasios-academias-y-otros.git hercix-platform
cd hercix-platform
```

### 2. Configurar el Backend
```bash
cd backend
cp .env.example .env
# Editar .env con tus credenciales (ver docs/SERVICES.md)

npm install
npx prisma generate       # Generar cliente Prisma
npx prisma db push        # Crear tablas (solo contra tu BD local o de pruebas)
npm run start:dev         # Servidor en http://localhost:3000/api
```

### 3. Configurar el Frontend
```bash
cd ../frontend
cp .env.example .env
# VITE_API_URL=http://localhost:3000/api y las variables VITE_AUTH0_* (ver docs/DEPLOYMENT.md)

npm install
npm run dev               # App en http://localhost:5173
```

### 4. Antes de abrir un PR
La CI exige **0 avisos de ESLint**, que compile y que pasen las pruebas:
```bash
cd backend  && npm run lint -- --max-warnings=0 && npm run build && npm test
cd frontend && npm run lint -- --max-warnings=0 && npm run build
```

---

## 📦 Módulos del Sistema

| Módulo | Descripción |
|---|---|
| **Auth** | Auth0 + JWT propio, refresh tokens con rotación, `/auth/me` |
| **Users** | Gestión de usuarios (ADMIN) y solicitudes de rol |
| **Gyms** | Gestión multi-tenant de gimnasios y búsqueda por ubicación (Haversine) |
| **Trainers** | Perfiles de entrenador y postulaciones a gimnasios |
| **Classes** | Programación de clases, reservas y asistencia |
| **Memberships** | Planes de membresía y suscripciones |
| **Marketplace** | Tienda de productos deportivos y órdenes |
| **Professionals** | Servicios profesionales y citas |
| **Events** | Torneos, masterclasses y eventos |
| **Payments** | Checkout y webhook de Mercado Pago |
| **Invoices** | Facturación |
| **Analytics** | KPIs de gimnasio y de plataforma (MRR, retención, asistencia) |
| **Marketing/CRM** | Campañas de email vía Resend |
| **Health** | Métricas de salud, metas y seguimiento del coach |
| **Wearables** | OAuth2 con Google (Google Fit) — solo API |
| **Recommendations** | IA (Gemini) para recomendaciones y chat |
| **Notifications** | Notificaciones en la plataforma |
| **Tickets** | Soporte |

---

## 👥 Roles del Sistema

| Rol | Descripción |
|---|---|
| `ADMIN` | Administrador de plataforma — acceso total |
| `GYM_OWNER` | Dueño de negocio deportivo — gestiona su(s) gimnasio(s) |
| `TRAINER` | Entrenador — crea y gestiona clases |
| `USER` | Atleta/cliente final — reserva clases, compra productos |

Toda cuenta nueva es `USER`. Los roles `GYM_OWNER` y `TRAINER` se piden desde el dashboard y los aprueba un `ADMIN`.

---

## 📚 Documentación

- [📖 Guía de Despliegue](./docs/DEPLOYMENT.md)
- [🏗️ Manual Técnico](./docs/TECHNICAL_MANUAL.md)
- [🧭 Arquitectura (resumen)](./docs/architecture.md)
- [📡 Referencia de Endpoints](./docs/api-endpoints.md)
- [👤 Manual de Usuario](./docs/USER_MANUAL.md)
- [🔌 Servicios Externos](./docs/SERVICES.md)
- [🗄️ Base de Datos](./docs/DATABASE_BACKUP.md)
- [🔐 Roles en Auth0](./GUIA_ROLES_AUTH0.md)

---

## 🔐 Seguridad

- Contraseñas hasheadas con **bcrypt**
- Tokens de Auth0 (RS256) validados con las claves públicas de Auth0
- JWT propio: access token corto (15 min por defecto) y refresh token de 7 días con rotación y revocación
- CORS solo para `hercix.com` y localhost; cabeceras de seguridad con `helmet` y en Vercel
- Límite de peticiones por IP y límites estrictos en login, registro y chat IA
- Webhook de Mercado Pago con firma verificada
- Variables sensibles **nunca** en el repositorio (`.env` en `.gitignore`)
- Guards de roles + comprobación de acceso al gimnasio en todos los endpoints protegidos

---

## 📄 Licencia

Proyecto propietario — © 2026 Hercix / SuperInkaWeb. Todos los derechos reservados.
