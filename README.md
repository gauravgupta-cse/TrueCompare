# TrueCompare

TrueCompare is a proof-first, bias-aware product comparison platform for Indian consumers. It combines product discovery, structured product data, evidence-aware comparison, priority-based scoring, and an AI assistant that is designed to cite supported evidence.

## Project structure

- `frontend/` — React 19, TypeScript, Vite, Tailwind CSS, Motion, and Vitest.
- `backend/` — Node.js, Express 5, TypeScript, Zod, Gemini integration, SerpApi product discovery, and Node's test runner.
- `shared/` — shared product/evidence schemas, JSON data, category registry, scoring, evidence, bias, and verdict logic.

There is no external database in this version. Product, phone, claim, and source records are stored as JSON. The bundled records are explicitly marked as sample data; they are for demonstrating and testing the architecture, not proof of real-world product performance or current pricing.

## Requirements

- Node.js 22 or later
- npm
- Optional API credentials for live product discovery and AI: SerpApi and Google Gemini

## Configuration

Copy `backend/.env.example` to `backend/.env` and set the values you have:

```env
PORT=5000
NODE_ENV=development
FRONTEND_ORIGIN=http://localhost:5173
GEMINI_API_KEY=
GEMINI_MODEL=
SERPAPI_API_KEY=
```

Keep `.env` files private. Do not commit API keys.

For a frontend hosted somewhere other than localhost, set `VITE_API_BASE_URL` in the frontend environment to the backend base URL.

## Install dependencies

Install each package separately:

```powershell
cd shared
npm ci
cd ..\backend
npm ci
cd ..\frontend
npm ci
```

## Run locally

Build the shared package once before starting the backend:

```powershell
cd shared
npm run build
```

Then open separate terminals from the project root:

**Backend**

```powershell
cd backend
npm run dev
```

**Frontend**

```powershell
cd frontend
npm run dev
```

The backend health endpoint is `http://localhost:5000/api/health`.

## Tests and builds

Run the package checks from the project root:

```powershell
cd shared
npm test
npm run typecheck
npm run build

cd ..\backend
npm test
npm run typecheck
npm run build

cd ..\frontend
npm test
npm run lint
npm run build
```

Frontend Vitest configuration includes the shared engine test files. The shared package's Node test checks run after its TypeScript build.

## Current limitations

- Bundled comparison records are sample/demo records; no real-world proof is implied by them.
- Live discovery requires a valid SerpApi key and depends on the provider's availability and quota.
- AI assistance requires a valid Gemini key and model setting.
- Rate limits and caches are in-memory in this version; multi-instance deployments should use shared infrastructure.
- No authentication, user accounts, or persistent user database are included.
