# Ask Your Business - Frontend

React + TypeScript + Vite + Tailwind CSS frontend for **Ask Your Business** (Phase 1 foundation).

## Structure

- `src/assets/` — Static assets
- `src/components/` — Reusable UI components
- `src/context/` — Application-wide React context (error handling)
- `src/hooks/` — Custom React hooks
- `src/layouts/` — Page layout components
- `src/pages/` — Top-level pages
- `src/services/` — Reusable API client and service modules
- `src/types/` — Shared TypeScript interfaces
- `src/utils/` — Environment, error normalization, and formatting helpers

## Setup & Run

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Runs by default at `http://localhost:5173` and connects to the backend API at `VITE_API_BASE_URL` (`http://localhost:8000/api/v1`).

## Scripts

- `npm run dev` — Start Vite development server
- `npm run typecheck` — Run TypeScript type checking
- `npm run build` — Typecheck and build production bundle
- `npm run preview` — Preview production build
