import type { TrendPoint } from "../types";

interface MiniTrendChartProps {
  title?: string;
  points: TrendPoint[];
  unit?: string;
  variant?: "bar" | "area";
  accentColor?: "indigo" | "emerald";
}

export function MiniTrendChart({
  title,
  points,
  unit = "",
  variant = "bar",
  accentColor = "indigo",
}: MiniTrendChartProps) {
  if (points.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-xs text-slate-400">
        No data points available for this chart.
      </div>
    );
  }

  const maxVal = Math.max(...points.map((p) => p.value), 1);
  const fillClass = accentColor === "emerald" ? "bg-emerald-500" : "bg-indigo-600";
  const strokeHex = accentColor === "emerald" ? "#10b981" : "#4f46e5";
  const fillSoftHex = accentColor === "emerald" ? "rgba(16,185,129,0.12)" : "rgba(79,70,229,0.12)";

  if (variant === "area" && points.length > 1) {
    const width = 440;
    const height = 140;
    const padX = 16;
    const padY = 14;
    const usableW = width - padX * 2;
    const usableH = height - padY * 2;

    const coords = points.map((p, idx) => {
      const x = padX + (idx / (points.length - 1)) * usableW;
      const y = padY + usableH - (p.value / maxVal) * usableH;
      return { x, y, ...p };
    });

    const linePath = coords.map((c, idx) => `${idx === 0 ? "M" : "L"} ${c.x} ${c.y}`).join(" ");
    const areaPath = `${linePath} L ${coords[coords.length - 1].x} ${height - padY} L ${coords[0].x} ${height - padY} Z`;

    return (
      <div>
        {title && <div className="mb-3 text-xs font-semibold text-slate-700">{title}</div>}
        <svg viewBox={`0 0 ${width} ${height}`} className="h-36 w-full overflow-visible" role="img" aria-label={title || "Trend chart"}>
          <line x1={padX} y1={padY} x2={width - padX} y2={padY} stroke="#e2e8f0" strokeDasharray="3 3" />
          <line x1={padX} y1={height / 2} x2={width - padX} y2={height / 2} stroke="#e2e8f0" strokeDasharray="3 3" />
          <line x1={padX} y1={height - padY} x2={width - padX} y2={height - padY} stroke="#e2e8f0" />
          <path d={areaPath} fill={fillSoftHex} />
          <path d={linePath} fill="none" stroke={strokeHex} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" />
          {coords.map((c) => (
            <circle key={c.label} cx={c.x} cy={c.y} r="3.5" fill="#ffffff" stroke={strokeHex} strokeWidth="2" />
          ))}
        </svg>
        <div className="mt-2 flex items-center justify-between px-1 text-[11px] text-slate-500">
          {points.map((p) => (
            <div key={p.label} className="text-center">
              <div className="font-medium text-slate-700 tabular-nums">
                {p.value}
                {unit}
              </div>
              <div>{p.label}</div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div>
      {title && <div className="mb-3 text-xs font-semibold text-slate-700">{title}</div>}
      <div className="flex h-36 items-end gap-3 border-b border-slate-200 pt-4">
        {points.map((point) => {
          const pct = Math.max(8, Math.round((point.value / maxVal) * 100));
          return (
            <div key={point.label} className="flex flex-1 flex-col items-center justify-end gap-1.5 h-full">
              <span className="text-[11px] font-medium text-slate-600 tabular-nums">
                {point.value}
                {unit}
              </span>
              <div
                className={`w-full max-w-[40px] rounded-t-md ${fillClass} transition-all`}
                style={{ height: `${pct}%` }}
                title={`${point.label}: ${point.value}${unit}`}
              />
            </div>
          );
        })}
      </div>
      <div className="mt-2 flex items-center gap-3">
        {points.map((point) => (
          <div key={point.label} className="flex-1 text-center text-[11px] text-slate-500">
            {point.label}
          </div>
        ))}
      </div>
    </div>
  );
}
