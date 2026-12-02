# Heritage Route Digital Guide Platform — Backend API

Express + Prisma + PostgreSQL REST API for the Heritage Route Digital Guide Platform.

## Prerequisites

- Node.js 20+
- PostgreSQL 15+ (or use the included local embedded PostgreSQL runner via `npm run db:local`)

## Setup

1. Install dependencies:

   ```bash
   cd backend
   npm install
   ```

2. Create your environment file from `.env.example`:

   ```bash
   cp .env.example .env
   ```

   Configure `DATABASE_URL`, `JWT_SECRET`, `ADMIN_EMAIL`, `ADMIN_PASSWORD`, and `CLIENT_ORIGIN`.

3. Start PostgreSQL:
   - If using your own PostgreSQL instance, ensure the `heritage_route` database exists and matches `DATABASE_URL`.
   - If you do not have PostgreSQL installed locally, run:

     ```bash
     npm run db:local
     ```

4. Run Prisma migrations and seed data:

   ```bash
   npx prisma migrate deploy
   npm run seed
   ```

5. Start the API server (port `8000`):

   ```bash
   npm run dev
   ```

Swagger / OpenAPI documentation is served at `http://localhost:8000/api/docs`.

## Environment Variables

| Variable | Description | Default / Example |
|---|---|---|
| `NODE_ENV` | `development`, `test`, or `production` | `development` |
| `PORT` | HTTP server port | `8000` |
| `DATABASE_URL` | PostgreSQL connection string | `postgresql://postgres:postgres@localhost:5432/heritage_route?schema=public` |
| `JWT_SECRET` | Secret for signing JWT access tokens | *(set a strong secret)* |
| `JWT_EXPIRES_IN` | Token lifetime | `7d` |
| `CLIENT_ORIGIN` | Allowed CORS origin(s), comma-separated | `http://localhost:5173` |
| `ADMIN_EMAIL` | Seeded administrator email | *(must not be default in production)* |
| `ADMIN_PASSWORD` | Seeded administrator password | *(must not be default in production)* |
| `STORAGE_DRIVER` | Media storage backend | `local` |
| `UPLOAD_DIR` | Local upload directory | `uploads` |

## Seed Data

`npm run seed` (`prisma/seed.js`) idempotently seeds:
- All **32 destinations** from `../src/data/destinations.js` (and merges `../src/data/images.json` if present)
- **9 languages** (`en` enabled; `hi`, `ta`, `te`, `kn`, `ml`, `bn`, `mr`, `gu` disabled by default)
- **1 admin user** from `ADMIN_EMAIL` / `ADMIN_PASSWORD`
- **3 sample heritage routes** composed exclusively of seeded destinations

Historical timelines, AR content, and multimedia uploads start empty and are managed by administrators.

## Testing

Ensure PostgreSQL is running (or wrap with the local runner) and run:

```bash
npm test
```

Using the embedded local PostgreSQL runner in a single command:

```bash
node scripts/local-postgres.js -- "npx prisma migrate deploy && npm test"
```

## API Endpoints Overview

### System & Docs
- `GET /api/health`
- `GET /api/docs` / `GET /api/docs.json`

### Auth
- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`

### Public (Tourist)
- `GET /api/destinations` (`?region=&category=&q=&page=&limit=&lang=`)
- `GET /api/destinations/:id`
- `GET /api/destinations/:id/timeline`
- `GET /api/destinations/:id/ar`
- `GET /api/destinations/:id/media` (`?type=&lang=`)
- `GET /api/routes`
- `GET /api/routes/:id`
- `GET /api/languages`
- `GET /api/translations`

### Authenticated Tourist
- `GET /api/profile`
- `PATCH /api/profile`
- `GET /api/profile/favourites`
- `POST /api/destinations/:id/favourite`
- `DELETE /api/destinations/:id/favourite`
- `GET /api/profile/visited`
- `POST /api/destinations/:id/visited`
- `DELETE /api/destinations/:id/visited`
- `POST /api/analytics/event` (anonymous or authenticated)

### Admin (`role=admin`)
- `GET|POST|PUT|DELETE /api/admin/destinations`
- `POST /api/admin/destinations/:id/images` · `DELETE /api/admin/destinations/:id/images/:imageId`
- `GET|POST|PUT|DELETE /api/admin/routes`
- `GET|POST|PUT|DELETE /api/admin/timeline`
- `GET|POST|PUT|DELETE /api/admin/ar-content`
- `GET|POST|PUT|DELETE /api/admin/media` (multipart `file` upload)
- `GET|POST|PUT|DELETE /api/admin/languages`
- `GET|POST|PUT|DELETE /api/admin/translations`
- `GET /api/admin/users`
- `GET /api/admin/analytics/summary`
- `GET /api/admin/analytics/visitors`
- `GET /api/admin/analytics/top-landmarks`
- `GET /api/admin/analytics/popular-routes`
- `GET /api/admin/analytics/ar`
