# 🗄️ Base de Datos — Backup y Restauración

> Instrucciones para crear copias de seguridad de la base de datos PostgreSQL (Neon) y restaurarlas.
> Última revisión: 02/12/2026.

> ⚠️ **Nunca borres el proyecto de Neon.** Borrar el proyecto elimina todas sus ramas, incluida producción.
> Para pruebas crea una **rama** y, al terminar, borra solo esa rama.

---

## Información de la Base de Datos

| Campo | Valor |
|---|---|
| **Motor** | PostgreSQL |
| **Proveedor** | Neon Cloud |
| **Proyecto** | Ver panel de Neon (no se publica el ID: el repositorio es público) |
| **Base de datos** | neondb |
| **Schema** | public |

---

## 1. Generar Backup (Dump SQL)

### Opción A — desde línea de comandos (recomendado)

```bash
# Exportar toda la base de datos a un archivo SQL
pg_dump "postgresql://neondb_owner:PASSWORD@<HOST>.neon.tech/neondb?sslmode=require" \
  --no-password \
  --format=plain \
  --no-owner \
  --no-acl \
  --file=backup_hercix_$(date +%Y%m%d_%H%M%S).sql

# Solo el schema (estructura sin datos)
pg_dump "postgresql://..." \
  --schema-only \
  --file=schema_hercix.sql

# Solo los datos (sin estructura)
pg_dump "postgresql://..." \
  --data-only \
  --file=data_hercix.sql
```

### Opción B — desde Neon Console
1. Ve a [console.neon.tech](https://console.neon.tech)
2. Proyecto → tu base de datos
3. Neon guarda historial para restaurar a un punto en el tiempo (ver sección 6)
4. Para un archivo `.sql`, usa `pg_dump` (opción A) con la cadena de conexión **directa** (`DIRECT_URL`)

### Opción C — Script automatizado desde Windows

Guarda este script como `backup.ps1` en la raíz del proyecto:

```powershell
# backup.ps1
$timestamp = Get-Date -Format "yyyyMMdd_HHmmss"
$filename = "backup_hercix_$timestamp.sql"
$env:PGPASSWORD = "<PASSWORD_DEL_ROL_NEON>"

pg_dump `
  --host=<HOST>.neon.tech `
  --port=5432 `
  --username=neondb_owner `
  --dbname=neondb `
  --no-password `
  --format=plain `
  --no-owner `
  --no-acl `
  --file=$filename

Write-Host "✅ Backup guardado: $filename"
```

Ejecutar:
```powershell
.\backup.ps1
```

---

## 2. Restaurar la Base de Datos

### Restaurar en Neon (misma BD)
```bash
# ADVERTENCIA: Esto sobreescribe los datos existentes
psql "postgresql://neondb_owner:PASSWORD@<HOST>.neon.tech/neondb?sslmode=require" \
  --file=backup_hercix_20260427.sql
```

### Restaurar en una nueva BD (Neon o local)
```bash
# 1. Crear la base de datos de destino (solo si es nueva)
createdb -h localhost -U postgres hercix_restore

# 2. Restaurar el dump
psql -h localhost -U postgres hercix_restore < backup_hercix_20260427.sql

# 3. Actualizar DATABASE_URL en .env con la nueva BD
# 4. Ejecutar: npx prisma generate
```

### Restaurar usando Prisma (solo schema)
Si solo necesitas recrear las tablas (sin datos):
```bash
# Desde el directorio backend/
npx prisma db push
# El repositorio no usa prisma migrate; prisma/migrations/ es solo de referencia.
```

---

## 3. Script de Backup Automático del Schema

El schema completo en formato Prisma se encuentra en:
```
backend/prisma/schema.prisma
```

Para regenerar todas las tablas desde cero en una BD PostgreSQL **vacía o de pruebas** (nunca contra producción a mano):
```bash
cd backend
# Configura DATABASE_URL en .env con la nueva BD
npx prisma db push        # Crea todas las tablas
npx prisma generate       # Genera el cliente TypeScript
```

---

## 4. Tablas del Sistema

Nombres reales de las tablas (`@@map` en `backend/prisma/schema.prisma`):

```sql
-- Usuarios, autenticación y roles
users, refresh_tokens, role_requests, invitations, audit_logs

-- Gimnasios y entrenadores
gyms, trainer_profiles, gym_trainers, gym_trainer_requests

-- Clases y reservas
classes, reservations

-- Membresías
membership_plans, user_memberships

-- Marketplace
products, orders, order_items

-- Servicios profesionales
professional_services, professional_bookings, provider_schedules

-- Eventos y patrocinios
events, sponsors, sponsorship_deals, vendor_applications

-- Pagos y facturas
payments, invoices

-- Marketing y CRM
marketing_campaigns, crm_notes

-- Salud y wearables
health_metrics, user_goals, coach_recommendations, activity_met_configs,
wearable_connections, wearable_metrics

-- Notificaciones y soporte
notifications, support_tickets
```

---

## 5. Verificar Integridad de la Base de Datos

```bash
# Contar registros de tablas principales
psql "postgresql://..." -c "
SELECT 
  (SELECT COUNT(*) FROM users) as usuarios,
  (SELECT COUNT(*) FROM gyms) as gimnasios,
  (SELECT COUNT(*) FROM classes) as clases,
  (SELECT COUNT(*) FROM orders) as ordenes,
  (SELECT COUNT(*) FROM user_memberships) as membresias;
"
```

---

## 6. Neon Backups Automáticos

Neon guarda un historial de cambios que permite restaurar a un punto en el tiempo. La ventana de restauración depende del plan contratado: revísala en el proyecto → **Settings**. No sustituye a un `pg_dump` periódico guardado fuera de Neon (si se borra el proyecto, se pierde también el historial).

Para restaurar a un punto en el tiempo:
1. Ve a Neon Console → **"Branches"**
2. Click en **"Restore"**
3. Selecciona la fecha/hora deseada
4. Neon crea una branch de restauración

---

## 📁 Archivos de Backup Recomendados

Mantén los siguientes archivos actualizados:

| Archivo | Contenido | Frecuencia |
|---|---|---|
| `schema_hercix.sql` | Solo estructura de tablas | En cada sprint |
| `backup_hercix_YYYYMMDD.sql` | Datos completos | Semanal |
| `backend/prisma/schema.prisma` | Schema Prisma | En cada cambio |
