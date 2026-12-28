# HumanCare Connect

Telemedicine platform: patients book doctors (video, clinic and house visits), doctors enroll and run their
dashboard, and admin, super admin, employee, partner and white label teams manage bookings, payments,
email, live chat and content.

This file is the starting point for a new developer. For how to add code, read [CONTRIBUTING.md](CONTRIBUTING.md).

## Repository layout

| Folder | What it is |
|---|---|
| `backend/` | Node.js + Express API and Socket.IO server (CommonJS), MongoDB through Mongoose |
| `frontend/` | React + Vite web app (ES modules), with server-side prerendering for public pages |
| `e2e/` | Playwright end-to-end tests for video calls (starts its own local stack) |
| `docs/` | Feature notes, reports, design references and test checklists |
| `deploy/` | Nginx examples and deployment runbooks |

### Backend (`backend/`)

| Path | Purpose |
|---|---|
| `server.js` | Entry point: Express setup, CORS, protected uploads, route mounting, Socket.IO (video call signaling) and startup |
| `routes/` | Express routers, one file per API area, mounted under `/api/...` in `server.js` |
| `controllers/` | Request handlers used by some routes |
| `services/<feature>/` | Business logic grouped by feature (email, liveChat, marketing, search, whiteLabel, ...). New features follow this pattern |
| `models/` | Mongoose schemas |
| `middleware/` | Auth (`verifyToken.js`, `authMiddleware.js`), rate limits, white label guards |
| `utils/` | Helpers. Some files here are services that will move to `services/` in a later phase |
| `jobs/` | Background jobs started by the server (email sync, retention, reconciliation, ...) |
| `config/` | MongoDB, S3 and Firebase setup |
| `scripts/` | One-off maintenance and migration scripts (run by hand, never by the server) |
| `tests/` | `node:test` unit and route tests; many use an in-memory MongoDB |

### Frontend (`frontend/src/`)

| Path | Purpose |
|---|---|
| `main.jsx`, `App.jsx` | App entry and all routes (most pages are lazy loaded) |
| `entry-server.jsx` | Server render entry used by the prerender build |
| `api.js`, `api/` | Central axios client (auth tokens, refresh) and feature API helpers. Call the backend through these |
| `pages/` | Route pages, grouped by area (`admin/`, `doctors/`, `user/`, `partner/`, `Conditions/`, `Blogs/`, ...) |
| `components/` | Shared components |
| `features/` | Self-contained features (currently `livechat/`) |
| `context/` | React contexts for each signed-in role, currency and pricing |
| `hooks/`, `utils/` | Shared hooks and helpers |
| `seo/` | Route metadata and redirects checked by the build |

## Prerequisites

- Node.js 22 (CI uses 22) and npm
- MongoDB for local development (a local `mongod`, or your own non-production cluster)

## Run locally

### Backend

```bash
cd backend
npm ci
# create backend/.env (git-ignored); see "Environment variables" below
npm run dev          # nodemon server.js, listens on PORT (default 5000)
```

The server picks its env file from `NODE_ENV`: `.env` (development), `.env.uat` (uat) or `.env.production`
(production).

### Frontend

```bash
cd frontend
npm ci
npm run dev          # Vite dev server; proxies /api and /socket.io to VITE_API_URL or http://localhost:5000
```

## Environment variables

Never commit real values. `backend/.env.example` and `frontend/.env.example` list the optional settings with
comments. The backend refuses to start without:

| Variable | Notes |
|---|---|
| `MONGO_URI` | MongoDB connection string. Never point local work at production |
| `JWT_SECRET` | Long random secret (`openssl rand -base64 64`) |
| `WL_COMPANY_JWT_SECRET` | Required in production; must differ from `JWT_SECRET` |
| `RTC_TURN_URLS`, `TURN_STATIC_AUTH_SECRET` | TURN relay for video calls |

Commonly set as well: `FRONTEND_URL` or `CORS_ALLOWED_ORIGINS`, `HTTPS` (UAT and production), Google sign-in,
S3, email and payment provider keys. `validateRuntimeConfig()` in `backend/server.js` prints what is missing at
startup.

Frontend `VITE_*` values end up in the public bundle, so no secrets go there.

## Tests and checks

| What | Command | Notes |
|---|---|---|
| Backend tests | `cd backend && npm test` | Downloads a MongoDB binary for the in-memory tests on first run |
| Backend integration tests | `cd backend && npm run test:integration` | Runs a real server; slower |
| Backend lint | `cd backend && npm run lint` | |
| Frontend lint | `cd frontend && npm run lint` | |
| Frontend unit tests | `cd frontend && npm test` | `node:test` files named `*.test.mjs` |
| Frontend build | `cd frontend && npm run build:uat` (or `build`, `build:prod`) | Runs SEO and CSS checks, the SSR build, prerender and the sitemap |
| Video call e2e | see the scripts in `e2e/package.json` | |

The prerender step fetches blogs, doctor profiles and prices from the API. Set `PRERENDER_SKIP_API=1` to build
static pages only (CI does this so it never calls a live API).

CI (`.github/workflows/ci.yml`) runs the backend tests, frontend unit tests, both linters and the frontend build
on every pull request to `uat` and `main`.

## Branches and releases

- `uat` is the integration branch and deploys to the UAT environment. `main` is production.
- Work on a feature branch from `uat`, open a pull request into `uat`, and test on UAT before it goes to `main`.
- Doctor enrollment work happens on the `doctor-enroll` branch only.

## Deployment

- Backend runs under PM2 with `backend/ecosystem.config.js` (`node server.js`, `NODE_ENV=production`).
- Nginx examples and runbooks are in `deploy/`.
- Frontend static hosting rules (redirects, SPA fallback) are in `frontend/render.yaml`.
