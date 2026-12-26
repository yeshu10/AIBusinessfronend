import type { KpiMetric } from "../types";

export function StatCard({ metric }: { metric: KpiMetric }) {
  const trendStyles =
    metric.trend === "up"
      ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
      : metric.trend === "down"
        ? "bg-rose-50 text-rose-700 ring-rose-200"
        : "bg-slate-100 text-slate-700 ring-slate-200";

  return (
    <div className="rounded-xl border border-slate-200/90 bg-white p-5 shadow-xs transition hover:border-slate-300">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium uppercase tracking-wider text-slate-500">
          {metric.label}
        </span>
        <span className={`rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${trendStyles}`}>
          {metric.change}
        </span>
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight text-slate-900 tabular-nums">
        {metric.value}
      </div>
      <div className="mt-1 text-xs text-slate-500">{metric.subtitle}</div>
    </div>
  );
}
