# Gestión de minutas (MVP)

Monorepo con **frontend** (Next.js + Supabase Auth + shadcn/ui) y **backend** (NestJS + Supabase con JWT del usuario para respetar RLS).

## Estructura

```
minutas/
├── backend/     # API NestJS, TypeORM, migraciones SQL (supabase/), scripts de utilidad
├── frontend/    # App Next.js
└── README.md
```

## Requisitos

- Node.js 20+
- Proyecto Supabase en la nube (o CLI local si desarrollas con Docker)

## Instalación

```bash
cd backend
npm install

cd ../frontend
npm install
```

## Variables de entorno

### Frontend — `frontend/.env.local`

Copia `frontend/.env.example` si partes de cero. Mínimo:

| Variable | Descripción |
|----------|-------------|
| `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto (Dashboard → Settings → API) |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` o `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave pública |
| `NEXT_PUBLIC_API_URL` | `http://localhost:3001` en desarrollo |
| `NEXTAUTH_URL` | `http://localhost:3000` |
| `NEXTAUTH_SECRET` | Cadena aleatoria larga (obligatorio) |

### Backend — `backend/.env`

Copia `backend/.env.example`. Mínimo:

| Variable | Descripción |
|----------|-------------|
| `SUPABASE_URL` | Misma URL que en el frontend |
| `SUPABASE_ANON_KEY` | Clave **anon** (JWT) del dashboard |
| `SUPABASE_SERVICE_ROLE_KEY` | Solo servidor; alta de usuarios por admin |
| `FRONTEND_ORIGIN` | `http://localhost:3000` |
| `DATABASE_URL` | Connection string de **Database** en Supabase (contraseña de la BD) |

La **service role** y la contraseña de Postgres no van al frontend ni a variables `NEXT_PUBLIC_*`.

## Levantar en desarrollo

**Dos terminales** (recomendado):

```bash
cd backend
npm run start:dev
```

```bash
cd frontend
npm run dev
```

- Web: [http://localhost:3000](http://localhost:3000)
- API: [http://localhost:3001/api/health](http://localhost:3001/api/health)

## Migraciones de base de datos

1. **TypeORM** (tablas base): desde `backend/`, con `DATABASE_URL` configurado:

   ```bash
   npm run migration:run
   ```

2. **Supabase SQL** (triggers, RLS, funciones): en el SQL Editor del dashboard, o con CLI desde `backend/`:

   ```bash
   npx supabase link --project-ref hetnblqdskicucsgclmd
   npx supabase db push
   ```

   Los archivos están en `backend/supabase/migrations/` (orden por timestamp en el nombre).

## Utilidades (backend)

```bash
cd backend
npm run supabase:cleanup    # Borra usuarios de prueba (requiere SERVICE_ROLE_KEY)
npm run seed:assignees      # Crea responsables demo para compromisos
```

## Registro y roles

- **`/register`**: registro con contraseña fuerte (si Email sign-ups está activo en Supabase).
- Tras el alta, el trigger crea la fila en `public.users`. Asigna rol si hace falta:

```sql
update public.users set role = 'secretary' where email = 'tu@correo.com';
```

## Build producción

```bash
cd backend && npm run build
cd ../frontend && npm run build
```

## Despliegue (Vercel + Render)

Arquitectura recomendada:

| Servicio | Plataforma | Carpeta |
|----------|------------|---------|
| Frontend (Next.js) | **Vercel** | `frontend/` |
| API (NestJS) | **Render** | `backend/` |
| Base de datos + Auth | **Supabase** | (ya en la nube) |

### 1. Backend en Render

1. Sube el repo a GitHub/GitLab.
2. En [Render](https://render.com) → **New** → **Blueprint** y selecciona el repo (usa `render.yaml`),  
   **o** crea un **Web Service** manual con:
   - **Root Directory:** `backend`
   - **Build Command:** `npm ci && npm run build`
   - **Start Command:** `npm run start:prod`
   - **Health Check Path:** `/api/health`
3. Variables de entorno en Render (Environment):

   | Variable | Valor |
   |----------|-------|
   | `NODE_ENV` | `production` |
   | `SUPABASE_URL` | Igual que en local |
   | `SUPABASE_ANON_KEY` | Clave anon del dashboard |
   | `SUPABASE_SERVICE_ROLE_KEY` | Service role (solo servidor) |
   | `DATABASE_URL` | Session pooler de Supabase (puerto **5432**) |
   | `FRONTEND_ORIGIN` | URL de Vercel, p. ej. `https://tu-app.vercel.app` |

   Anota la URL pública del servicio, p. ej. `https://minutas-api.onrender.com`.

> **Nota:** El plan free de Render duerme tras inactividad; la primera petición puede tardar ~30 s.

### 2. Frontend en Vercel

1. Importa el mismo repo en [Vercel](https://vercel.com).
2. **Root Directory:** `frontend` (importante en monorepo).
3. Variables de entorno en Vercel (Settings → Environment Variables):

   | Variable | Valor |
   |----------|-------|
   | `NEXT_PUBLIC_SUPABASE_URL` | URL del proyecto Supabase |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Clave anon |
   | `NEXT_PUBLIC_API_URL` | URL de Render **sin** barra final |
   | `NEXTAUTH_URL` | URL de Vercel, p. ej. `https://tu-app.vercel.app` |
   | `NEXTAUTH_SECRET` | Mismo valor estable que en local (`openssl rand -base64 32`) |

4. Despliega. Vercel detecta Next.js automáticamente (`frontend/vercel.json`).

### 3. Supabase (Auth)

En el dashboard de Supabase → **Authentication** → **URL Configuration**:

- **Site URL:** tu dominio de Vercel (`https://tu-app.vercel.app`)
- **Redirect URLs:** añade:
  - `https://tu-app.vercel.app/**`
  - `http://localhost:3000/**` (para seguir desarrollando en local)

### 4. CORS y previews

`FRONTEND_ORIGIN` en Render acepta varias URLs separadas por coma. Si usas preview deployments de Vercel, incluye también esas URLs, por ejemplo:

```
FRONTEND_ORIGIN=https://minutas.vercel.app,https://minutas-git-main-usuario.vercel.app
```

### 5. Verificación

- API: `https://minutas-api.onrender.com/api/health` → `{ "status": "ok" }`
- Web: abre tu URL de Vercel, inicia sesión y comprueba el dashboard.

## Notas

- El backend valida el access token con Supabase Auth; las políticas RLS siguen aplicando.
- Si rotaste claves en el dashboard, actualiza `backend/.env` y `frontend/.env.local` y reinicia ambos servidores.
