# Local Development Setup (`VCS-Backend` + `VCS-Frontend`)

Run the API containers, backend server, and Vite dev server together so cookie auth (`HttpOnly` refresh cookies on `/api/v1/auth`) and CORS origins align on `localhost`.

## Prerequisites

- **Node.js `26.14.0`** (`nvm use` in both repositories; see `.nvmrc`)
- **Docker Desktop** running (starts MongoDB, MinIO S3, Redis, and Mailpit locally)

## 1. Start Infrastructure Containers & Backend API (`VCS-Backend`)

From the `VCS-Backend/` directory:

```bash
cp .env.example .env
# Edit JWT_ACCESS_SECRET and REFRESH_TOKEN_PEPPER to random 32+ char local strings if needed
nvm use
npm ci
docker compose up -d
npm run dev
```

By default, `VCS-Backend` listens on `http://localhost:3002` with:
- MongoDB on `127.0.0.1:27017`
- MinIO S3 API on `http://127.0.0.1:9000` (Console `http://127.0.0.1:9001`, credentials in `VCS-Backend/.env.example`)
- Redis on `127.0.0.1:6379`
- Mailpit SMTP on `127.0.0.1:1025` (Web inbox at `http://localhost:8025` for verification and reset emails)

Ensure `VCS-Backend/.env` allows the Vite dev origin:

```dotenv
CORS_ORIGINS=http://localhost:5173
APP_URL=http://localhost:5173
API_URL=http://localhost:3002
```

## 2. Start Frontend Web App (`VCS-Frontend`)

In a second terminal, from the `VCS-Frontend/` directory:

```bash
cp .env.example .env
nvm use
npm ci
npm run dev
```

`VCS-Frontend/.env`:

```dotenv
VITE_API_URL=http://localhost:3002
```

Open `http://localhost:5173`. Both `localhost:5173` and `localhost:3002` share the same `localhost` site so `HttpOnly; SameSite=Lax; Path=/api/v1/auth` refresh cookies work without cross-site cookie blocking (avoid mixing `127.0.0.1` in one and `localhost` in the other).

## 3. Useful Verification Commands (`VCS-Frontend`)

```bash
npm run lint
npm run format:check
npm run typecheck
npm test
npm run build
npm audit --omit=dev --audit-level=high
```

## 4. Environment & Preview Security Rules

- **No secrets in `VITE_*`:** Vite bundles every `VITE_*` variable into public client JavaScript. Keep `VITE_API_URL` strictly to a public origin URL; never place database URIs, JWT secrets, or third-party API keys in `VITE_*` variables.
- **Vercel preview isolation:** Set `VITE_API_URL` for Vercel Preview deployments only to an isolated staging/mock API (never production data/credentials).
- **Credentialed CORS (`localhost:5173` → `localhost:3002`):** `VCS-Backend` defaults `CORS_ORIGINS=http://localhost:5173` with `credentials: true` and sets the `HttpOnly; SameSite=Lax; Path=/api/v1/auth` refresh cookie on login/register/refresh. Always open the app at `http://localhost:5173` (matching `CORS_ORIGINS` and `localhost`) rather than `127.0.0.1:5173`.

