# 🚀 Hercix Backend — API REST (NestJS)

Este es el backend oficial de **Hercix**, una plataforma SaaS y Marketplace deportivo multi-tenant. Está construido con **NestJS**, **TypeScript**, **PostgreSQL** y **Prisma ORM**.

---

## 🛠️ Stack Tecnológico

- **Framework**: NestJS (v11) con Node.js (v22 en la CI)
- **Lenguaje**: TypeScript (v5)
- **Base de Datos**: PostgreSQL (Neon Cloud)
- **ORM**: Prisma (v6)
- **Autenticación**: Auth0 (RS256, principal) + JWT propio con refresh tokens (cuentas antiguas)
- **Servicios de Terceros**: 
  - **Resend** (Emails transaccionales y de marketing)
  - **Google Gemini API** (IA de recomendaciones y chat de salud)
  - **Mercado Pago** (pagos)
  - **Google OAuth2 / Google Fit** (wearables)

---

## 📋 Requisitos Previos

Asegúrate de tener instalado:
- **Node.js** 22
- **npm** (versión 10 o superior)
- **PostgreSQL** (local o cuenta en Neon Cloud)

---

## ⚙️ Instalación y Configuración Local

1. **Instalar Dependencias**:
   ```bash
   npm install
   ```

2. **Configurar Variables de Entorno**:
   Copia el archivo de ejemplo y edítalo con tus credenciales:
   ```bash
   cp .env.example .env
   ```
   *Nota: Consulta `docs/SERVICES.md` en la raíz del proyecto para obtener detalles sobre cómo conseguir las claves de API (Auth0, Mercado Pago, Resend, Gemini, etc.).*

3. **Configurar la Base de Datos con Prisma**:
   Genera el cliente de Prisma y aplica las tablas a tu base **local o de pruebas** (nunca a producción a mano):
   ```bash
   npx prisma generate
   npx prisma db push
   ```

4. **Ejecutar Datos de Semilla (Seed - Opcional)**:
   Puedes precargar datos comerciales de prueba (necesita `SEED_DEFAULT_PASSWORD` en `.env`; no corre con `NODE_ENV=production`):
   ```bash
   npm run seed:commercial
   ```

---

## 🚀 Ejecución del Servidor

```bash
# Modo Desarrollo (con recarga automática)
npm run start:dev

# Construir para Producción
npm run build

# Ejecutar en Producción
npm run start:prod
```

El servidor local se iniciará en `http://localhost:3000/api`.

---

## 📖 Documentación de la API (Swagger)

Cuando el servidor esté corriendo en desarrollo, puedes acceder a la documentación interactiva de Swagger en:
`http://localhost:3000/api/docs` (en producción está desactivada salvo `SWAGGER_ENABLED=true`).

La lista completa de endpoints está en [`docs/api-endpoints.md`](../docs/api-endpoints.md).

---

## ✅ Calidad (lo mismo que exige la CI)

```bash
npm run lint -- --max-warnings=0   # ESLint sin avisos (npm run lint:fix corrige lo automático)
npm run build
npm test                            # Jest (archivos *.spec.ts en src/)
```

---

## 🔗 Despliegue en Producción (Render)

El backend está configurado para desplegarse fácilmente en **Render**:
1. Crea un **Web Service** en Render.
2. Conecta tu repositorio.
3. Configura el directorio raíz a `backend`.
4. Define los comandos:
   - **Build Command**: `npm install --include=dev && npx prisma generate && npm run build`
   - **Start Command**: `npx prisma db push && node dist/src/main`
5. Agrega las variables de entorno en el panel de Render (lista en [`docs/DEPLOYMENT.md`](../docs/DEPLOYMENT.md)).
