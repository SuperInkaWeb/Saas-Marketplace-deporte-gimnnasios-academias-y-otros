# 💻 Hercix Frontend — Aplicación Cliente (React)

Este es el frontend oficial de **Hercix**, la interfaz de usuario para atletas, entrenadores, dueños de gimnasios y administradores. Está construido sobre **React**, **Vite**, **TypeScript** y estilizado con **TailwindCSS** y **Framer Motion**.

---

## 🛠️ Stack Tecnológico

- **Librería Core**: React (v19)
- **Compilador/Bundle**: Vite (v8)
- **Lenguaje**: TypeScript
- **Estilos**: TailwindCSS (v4) + Glassmorphism personalizado
- **Animaciones**: Framer Motion
- **Iconografía**: Lucide React
- **Cliente HTTP**: Axios
- **Router**: React Router DOM (v7)
- **Autenticación**: Auth0 (`@auth0/auth0-react`)
- **Mapas**: Leaflet + OpenStreetMap

---

## 📋 Requisitos Previos

Asegúrate de tener instalado:
- **Node.js** 22
- **npm** (versión 10 o superior)

---

## ⚙️ Instalación y Configuración Local

1. **Instalar Dependencias**:
   ```bash
   npm install
   ```

2. **Configurar Variables de Entorno**:
   Copia el archivo de ejemplo y edítalo con la URL de tu API del backend:
   ```bash
   cp .env.example .env
   ```
   Por defecto para desarrollo local:
   ```env
   VITE_API_URL=http://localhost:3000/api
   VITE_AUTH0_DOMAIN=<tu-tenant>.us.auth0.com
   VITE_AUTH0_CLIENT_ID=<client-id-de-la-spa>
   VITE_AUTH0_AUDIENCE=<identificador-de-la-api>
   ```

---

## 🚀 Ejecución de la Aplicación

```bash
# Servidor de Desarrollo local (HMR)
npm run dev

# Construir para Producción (Genera la carpeta /dist)
npm run build

# Previsualizar la compilación de producción localmente
npm run preview
```

La aplicación se iniciará en `http://localhost:5173`.

Antes de abrir un PR (lo exige la CI): `npm run lint -- --max-warnings=0 && npm run build`.

---

## 🗂️ Dónde está cada cosa

- `src/context/AuthProvider.tsx` — proveedor de autenticación (Auth0 + `/auth/me`); `src/context/auth-context.ts` — contexto y hook `useAuth`
- `src/api/api-client.ts` — instancia de Axios con el token
- `src/types/` — tipos compartidos (`ApiError`, gimnasios, clases, salud...)
- `src/pages/` — pantallas por área; `src/components/` — componentes por área

---

## 🔗 Despliegue en Producción (Vercel)

El frontend está optimizado para su despliegue en **Vercel**:
1. Crea un nuevo proyecto en Vercel.
2. Conecta el repositorio de GitHub.
3. Configura el directorio raíz a `frontend`.
4. El framework preset se detectará automáticamente como `Vite`.
5. Configura `VITE_API_URL` (ej. `https://<TU-BACKEND>.onrender.com/api`) y las variables `VITE_AUTH0_*`.
6. Haz clic en **Deploy**.
