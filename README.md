# Ask Your Business - Frontend

React + TypeScript + Vite + Tailwind CSS v4 frontend for **Ask Your Business**.

## Structure

- `src/assets/` — Brand logo and static assets
- `src/components/` — Reusable UI components (`DynamicChart` powered by Recharts, `SqlResultPanel` with chart/table view & CSV export, `StatCard`, `PageHeader`, `DataSourceBadge`, `LoadingState`, `EmptyState`, `InlineErrorState`, `HealthCard`, `ProtectedRoute`, `PublicOnlyRoute`, `RoleBadge`)
- `src/context/` — `AuthContext` (JWT + automatic refresh token rotation + active organization) and `AppErrorContext`
- `src/hooks/` — Custom React hooks
- `src/layouts/` — `AuthLayout` and responsive `DashboardLayout` (collapsible sidebar + mobile drawer)
- `src/pages/` — 9 dashboard pages + auth pages
- `src/services/` — `ApiClient`, live API services (`authService`, `userService`, `organizationService`, `healthService`), and typed preview service (`biPreviewService`)
- `src/types/` — TypeScript interfaces (`auth.ts`, `bi.ts`, `health.ts`, `organization.ts`, `api.ts`)
- `src/utils/` — Environment, error normalization, and formatting helpers
- `src/test/` — Vitest + React Testing Library page & RBAC tests

## Pages & Integration Status

| Page | Route | Integration Status |
| :--- | :--- | :--- |
| Dashboard Overview | `/dashboard` | **Live API** (Org, RBAC, Health) + **UI Preview** (KPIs, Trends, Insights, Activity) |
| AI Business Assistant | `/ask-ai` | **Live API** (`/api/v1/assistant/chat`, `/api/v1/assistant/conversations`, `/api/v1/rag/index`, RBAC `analytics-access`) |
| Data Sources | `/data-sources` | **UI Preview** (Backend connector APIs pending) |
| Upload Data | `/upload` | **Live API** (`/api/v1/organizations/{org_id}/uploads`) |
| Datasets | `/datasets` | **Live API** (`/api/v1/organizations/{org_id}/datasets`) |
| Analytics & Insights | `/insights` | **Live API** (RBAC `analytics-access`) + **UI Preview** (Timeframe charts & insights) |
| Conversation History | `/history` | **Live API** (`/api/v1/assistant/conversations`) |
| Organization Settings | `/organizations` | **Live API** (100% real CRUD + RBAC membership management) |
| User Profile | `/profile` | **Live API** (100% real profile, password rotation, session revocation) |
| Auth (Login / Register / Forgot Password) | `/login`, `/register`, `/forgot-password` | **Live API** |

## Setup & Scripts

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

- `npm run dev` — Start Vite development server (`http://localhost:5173`)
- `npm test` — Run Vitest + React Testing Library suite
- `npm run typecheck` — Run TypeScript type checking
- `npm run build` — Typecheck and build production bundle
