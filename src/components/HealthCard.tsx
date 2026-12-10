import type { HealthData } from "../types";
import { formatTimestamp } from "../utils";
import { StatusBadge } from "./StatusBadge";

interface HealthCardProps {
  health: HealthData | null;
  loading: boolean;
  onRefresh: () => void;
}

export function HealthCard({ health, loading, onRefresh }: HealthCardProps) {
  const isHealthy = health?.status === "ok" && Boolean(health.database?.connected);

  return (
    <section className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-800 pb-4">
        <div>
          <h2 className="text-lg font-semibold text-white">System Readiness</h2>
          <p className="text-sm text-slate-400">
            Live verification of React frontend, FastAPI backend, and PostgreSQL connection.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {health ? (
            <StatusBadge
              healthy={isHealthy}
              label={isHealthy ? "All Systems Operational" : "Degraded"}
            />
          ) : (
            <StatusBadge healthy={false} label={loading ? "Checking..." : "Disconnected"} />
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-lg bg-blue-600 px-3.5 py-2 text-sm font-medium text-white transition hover:bg-blue-500 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Checking..." : "Re-check"}
          </button>
        </div>
      </div>

      {health ? (
        <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
              API Service
            </div>
            <div className="mt-1 text-base font-semibold text-slate-100">{health.service}</div>
            <div className="mt-1 text-xs text-slate-400">
              v{health.version} &middot; {health.environment}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Database
            </div>
            <div className="mt-1 text-base font-semibold text-slate-100">
              {health.database?.connected ? "Connected" : "Disconnected"} (
              {health.database?.dialect ?? "unknown"})
            </div>
            <div className="mt-1 text-xs text-slate-400">
              Latency: {health.database?.latency_ms ?? "-"} ms &middot; Migration:{" "}
              {health.database?.alembic_revision ?? "none"}
            </div>
          </div>

          <div className="rounded-xl border border-slate-800 bg-slate-950/60 p-4">
            <div className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Last Checked
            </div>
            <div className="mt-1 text-base font-semibold text-slate-100">
              {formatTimestamp(health.timestamp)}
            </div>
            <div className="mt-1 text-xs text-slate-400">Endpoint: /api/v1/health/ready</div>
          </div>
        </div>
      ) : (
        <div className="mt-5 rounded-xl border border-dashed border-slate-800 p-6 text-center text-sm text-slate-400">
          {loading
            ? "Connecting to backend API..."
            : "Backend readiness status is currently unavailable."}
        </div>
      )}
    </section>
  );
}
