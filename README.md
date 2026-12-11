# Ask Your Business - Frontend

React + TypeScript + Vite + Tailwind CSS frontend for **Ask Your Business**.

## Structure

- `src/assets/` — Static assets
- `src/components/` — Reusable UI components, `ProtectedRoute`, `PublicOnlyRoute`, `RoleBadge`
- `src/context/` — `AuthContext` (JWT + automatic refresh token rotation + active organization) and `AppErrorContext`
- `src/hooks/` — Custom React hooks
- `src/layouts/` — `AuthLayout` and `DashboardLayout`
- `src/pages/` — `LoginPage`, `RegisterPage`, `ForgotPasswordPage`, `DashboardPage`, `ProfilePage`, `OrganizationSettingsPage`
- `src/services/` — Reusable `ApiClient` (auto Bearer injection & 401 refresh retry) and typed API services
- `src/types/` — Shared TypeScript interfaces
- `src/utils/` — Environment, error normalization, and formatting helpers

## Setup & Run

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

Runs at `http://localhost:5173` and connects to `VITE_API_BASE_URL` (`http://localhost:8000/api/v1`).

## Routes

- Public (redirects to `/dashboard` when signed in): `/login`, `/register`, `/forgot-password`
- Protected (requires authenticated session): `/dashboard`, `/organizations`, `/profile`

## Scripts

- `npm run dev` — Start Vite development server
- `npm run typecheck` — Run TypeScript type checking
- `npm run build` — Typecheck and build production bundle
- `npm run preview` — Preview production build
