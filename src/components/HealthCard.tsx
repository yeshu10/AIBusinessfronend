import type { HealthData } from "../types";
import { formatTimestamp } from "../utils";
import { DataSourceBadge } from "./DataSourceBadge";
import { StatusBadge } from "./StatusBadge";

interface HealthCardProps {
  health: HealthData | null;
  loading: boolean;
  onRefresh: () => void;
}

export function HealthCard({ health, loading, onRefresh }: HealthCardProps) {
  const isHealthy = health?.status === "ok" && Boolean(health.database?.connected);

  return (
    <section className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-slate-900">Platform &amp; Database Readiness</h2>
            <DataSourceBadge mode="live_api" />
          </div>
          <p className="mt-0.5 text-xs text-slate-500">
            Live verification of FastAPI backend and PostgreSQL connection.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          {health ? (
            <StatusBadge
              healthy={isHealthy}
              label={isHealthy ? "Operational" : "Degraded"}
            />
          ) : (
            <StatusBadge healthy={false} label={loading ? "Checking..." : "Disconnected"} />
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={loading}
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Checking..." : "Refresh"}
          </button>
        </div>
      </div>

      {health ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              API Service
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-900">{health.service}</div>
            <div className="mt-0.5 text-xs text-slate-500">
              v{health.version} &middot; {health.environment}
            </div>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              PostgreSQL
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-900">
              {health.database?.connected ? "Connected" : "Disconnected"} (
              {health.database?.dialect ?? "unknown"})
            </div>
            <div className="mt-0.5 text-xs text-slate-500 tabular-nums">
              {health.database?.latency_ms ?? "-"} ms &middot; Rev:{" "}
              {health.database?.alembic_revision ?? "none"}
            </div>
          </div>

          <div className="rounded-lg border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-slate-400">
              Last Verified
            </div>
            <div className="mt-1 text-sm font-semibold text-slate-900">
              {formatTimestamp(health.timestamp)}
            </div>
            <div className="mt-0.5 text-xs text-slate-500">/api/v1/health/ready</div>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-slate-200 p-5 text-center text-xs text-slate-500">
          {loading
            ? "Connecting to backend API..."
            : "Backend readiness status is currently unavailable."}
        </div>
      )}
    </section>
  );
}
