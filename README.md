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

## Notas

- El backend valida el access token con Supabase Auth; las políticas RLS siguen aplicando.
- Si rotaste claves en el dashboard, actualiza `backend/.env` y `frontend/.env.local` y reinicia ambos servidores.
