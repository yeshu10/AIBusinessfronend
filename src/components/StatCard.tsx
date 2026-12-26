import type { ReactNode } from "react";
import type { KpiMetric } from "../types";

export function StatCard({
  metric,
  icon,
}: {
  metric: KpiMetric;
  icon?: ReactNode;
}) {
  const trendStyles =
    metric.trend === "up"
      ? "bg-[#F0FDF4] text-[#16A34A] ring-[#BBF7D0]"
      : metric.trend === "down"
        ? "bg-[#FEF2F2] text-[#DC2626] ring-[#FECACA]"
        : "bg-[#EFF6FF] text-[#2563EB] ring-[#BFDBFE]";

  return (
    <div className="rounded-xl border border-[#E2E8F0] bg-white p-5 shadow-[0_1px_2px_0_rgba(15,23,42,0.04)] transition hover:border-[#2563EB]/40">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-2">
          {icon && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[#EFF6FF] text-[#2563EB]">
              {icon}
            </span>
          )}
          <span className="text-xs font-medium uppercase tracking-wider text-[#64748B]">
            {metric.label}
          </span>
        </div>
        <span
          className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium ring-1 ${trendStyles}`}
        >
          {metric.change}
        </span>
      </div>
      <div className="mt-3 text-2xl font-semibold tracking-tight text-[#0F172A] tabular-nums">
        {metric.value}
      </div>
      <div className="mt-1 text-xs text-[#64748B]">{metric.subtitle}</div>
    </div>
  );
}
