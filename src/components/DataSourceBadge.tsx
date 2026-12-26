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
          ? "bg-[#F0FDF4] text-[#16A34A] ring-[#BBF7D0]"
          : "bg-[#FFFBEB] text-[#D97706] ring-[#FDE68A]"
      }`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${isLive ? "bg-[#16A34A]" : "bg-[#F59E0B]"}`}
      />
      {text}
    </span>
  );
}
