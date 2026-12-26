import type { DataSourceMode } from "../types";

interface DataSourceBadgeProps {
  mode: DataSourceMode;
  label?: string;
}

export function DataSourceBadge({ mode, label }: DataSourceBadgeProps) {
  const isLive = mode === "live_api";
  const text = label ?? (isLive ? "Live API" : "UI Preview · Backend API Pending");

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-[11px] font-medium ring-1 ${
        isLive
          ? "bg-emerald-50 text-emerald-700 ring-emerald-200"
          : "bg-amber-50 text-amber-800 ring-amber-200"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-emerald-500" : "bg-amber-500"}`}
      />
      {text}
    </span>
  );
}
