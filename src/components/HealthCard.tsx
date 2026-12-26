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
    <section className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)]">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E2E8F0] pb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-[#0F172A]">Platform &amp; Database Readiness</h2>
            <DataSourceBadge mode="live_api" />
          </div>
          <p className="mt-0.5 text-xs text-[#64748B]">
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
            className="rounded-lg border border-[#E2E8F0] bg-white px-3 py-1.5 text-xs font-medium text-[#0F172A] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {loading ? "Checking..." : "Refresh"}
          </button>
        </div>
      </div>

      {health ? (
        <div className="mt-4 grid gap-3 sm:grid-cols-3">
          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
              API Service
            </div>
            <div className="mt-1 text-sm font-semibold text-[#0F172A]">{health.service}</div>
            <div className="mt-0.5 text-xs text-[#64748B]">
              v{health.version} &middot; {health.environment}
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
              PostgreSQL
            </div>
            <div className="mt-1 text-sm font-semibold text-[#0F172A]">
              {health.database?.connected ? "Connected" : "Disconnected"} (
              {health.database?.dialect ?? "unknown"})
            </div>
            <div className="mt-0.5 text-xs text-[#64748B] tabular-nums">
              {health.database?.latency_ms ?? "-"} ms &middot; Rev:{" "}
              {health.database?.alembic_revision ?? "none"}
            </div>
          </div>

          <div className="rounded-lg border border-[#E2E8F0] bg-[#F8FAFC] p-3.5">
            <div className="text-[11px] font-medium uppercase tracking-wider text-[#64748B]">
              Last Verified
            </div>
            <div className="mt-1 text-sm font-semibold text-[#0F172A]">
              {formatTimestamp(health.timestamp)}
            </div>
            <div className="mt-0.5 text-xs text-[#64748B]">/api/v1/health/ready</div>
          </div>
        </div>
      ) : (
        <div className="mt-4 rounded-lg border border-dashed border-[#E2E8F0] p-5 text-center text-xs text-[#64748B]">
          {loading
            ? "Connecting to backend API..."
            : "Backend readiness status is currently unavailable."}
        </div>
      )}
    </section>
  );
}
