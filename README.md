# Heritage Route – Explore India (Full-Stack Platform)

Digital Heritage Guide platform covering 32 destinations across India with an Express + Prisma + PostgreSQL backend and a React + Vite frontend styled in the **Imperial Emerald & Champagne Gold** theme.

## Project Structure

- `src/` — React + Vite frontend (Tourist pages, React Leaflet interactive map, Three.js WebAR/3D `.glb` viewer, Recharts analytics, protected Admin dashboard)
- `backend/` — Node.js + Express + Prisma + PostgreSQL REST API (`http://localhost:8000/api`, Swagger UI at `/api/docs`)

## Running Locally

### 1. Start PostgreSQL & Backend API (`:8000`)

If you do not have PostgreSQL installed locally, start the bundled local PostgreSQL server first:

```bash
cd backend
npm install
npm run db:local
```

In another terminal (or with your own PostgreSQL instance matching `backend/.env`):

```bash
cd backend
npx prisma migrate deploy
npm run seed
npm run dev
```

### 2. Start Frontend (`:5173`)

```bash
npm install
npm run dev
```

Frontend `.env` defaults to:

```env
VITE_API_URL=http://localhost:8000/api
VITE_USE_MOCK=false
```

Set `VITE_USE_MOCK=true` only if you want to preview the frontend without running the backend.

## Testing

Backend Vitest + Supertest integration suite:

```bash
cd backend
node scripts/local-postgres.js -- "npx prisma migrate deploy && npm test"
```

Frontend production build:

```bash
npm run build
```
